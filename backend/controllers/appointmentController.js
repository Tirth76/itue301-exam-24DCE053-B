const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const appointmentEvents = require('../events/appointmentEvents');

const NEXT_STATUS_MAP = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

const generateAppointmentNo = () => {
  const timestampPart = Date.now().toString().slice(-6);
  const randomPart = Math.floor(100 + Math.random() * 900);
  return `MS${timestampPart}${randomPart}`;
};

const computeFee = (consultationFee, visitType) => {
  if (visitType === 'video') {
    return Math.round(consultationFee * 0.8);
  }
  return consultationFee;
};

const findAppointmentByIdOrNo = async (identifier) => {
  if (typeof identifier === 'string' && identifier.startsWith('MS')) {
    return Appointment.findOne({ appointmentNo: identifier });
  }
  return Appointment.findById(identifier);
};

/**
 * POST /api/v1/appointments
 * Patient-only: books an appointment with clash check, server-side fee calculation,
 * and asynchronous SMS reminder event emission.
 */
const bookAppointment = async (req, res, next) => {
  try {
    const { doctorId, timeSlot } = req.body;
    const normalizedDate = req.normalizedDate;
    const visitType = req.validatedVisitType;

    const doctor = await Doctor.findById(doctorId);
    if (!doctor || !doctor.isAvailable) {
      return res.status(400).json({
        success: false,
        message: 'Selected doctor does not exist or is currently unavailable.',
      });
    }

    const existingClash = await Appointment.findOne({
      doctorId,
      date: normalizedDate,
      timeSlot,
      status: { $ne: 'cancelled' },
    });

    if (existingClash) {
      return res.status(409).json({
        success: false,
        message: 'This time slot is already booked for the selected doctor.',
      });
    }

    const fee = computeFee(doctor.consultationFee, visitType);
    const appointmentNo = generateAppointmentNo();

    const appointment = await Appointment.create({
      appointmentNo,
      patientId: req.user.id,
      doctorId,
      date: normalizedDate,
      timeSlot,
      visitType,
      fee,
      status: 'booked',
    });

    await appointment.populate('doctorId', 'name specialization');

    // Fire-and-forget asynchronous reminder event (does not block 201 response)
    appointmentEvents.emit('appointment-booked', {
      appointmentNo: appointment.appointmentNo,
      doctorName: doctor.name,
      date: normalizedDate.toISOString().split('T')[0],
      timeSlot: appointment.timeSlot,
    });

    return res.status(201).json({
      success: true,
      message: 'Appointment booked successfully.',
      appointmentNo: appointment.appointmentNo,
      appointment,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * GET /api/v1/appointments/my
 * Patient-only: lists appointments for the logged-in patient, newest first.
 */
const getMyAppointments = async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .sort({ date: -1, createdAt: -1 })
      .populate('doctorId', 'name specialization')
      .lean();

    return res.status(200).json({
      success: true,
      appointments,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * GET /api/v1/appointments
 * Doctor/Admin: lists all appointments for doctor workflow panel.
 */
const getAllAppointments = async (req, res, next) => {
  try {
    const appointments = await Appointment.find()
      .sort({ date: -1, timeSlot: 1 })
      .populate('doctorId', 'name specialization')
      .populate('patientId', 'name email phone')
      .lean();

    return res.status(200).json({
      success: true,
      appointments,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * PATCH /api/v1/appointments/:id/cancel
 * Owner-only: cancels an appointment if its current status is 'booked'.
 */
const cancelAppointment = async (req, res, next) => {
  try {
    const appointment = await findAppointmentByIdOrNo(req.params.id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only cancel your own appointments.',
      });
    }

    if (appointment.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel an appointment with status "${appointment.status}". Only "booked" appointments can be cancelled.`,
      });
    }

    appointment.status = 'cancelled';
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      message: 'Appointment cancelled successfully.',
      appointment,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * PATCH /api/v1/appointments/:id/status
 * Doctor-only: advances appointment status forward only:
 * booked -> checked-in -> in-consultation -> completed
 */
const updateAppointmentStatus = async (req, res, next) => {
  try {
    const appointment = await findAppointmentByIdOrNo(req.params.id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    const nextAllowedStatus = NEXT_STATUS_MAP[appointment.status];
    if (!nextAllowedStatus) {
      return res.status(400).json({
        success: false,
        message: `Appointment with status "${appointment.status}" cannot be advanced further.`,
      });
    }

    const requestedStatus = req.body?.status;
    if (requestedStatus && requestedStatus !== nextAllowedStatus) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from "${appointment.status}" to "${requestedStatus}". Next allowed status is "${nextAllowedStatus}".`,
      });
    }

    appointment.status = nextAllowedStatus;
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');
    await appointment.populate('patientId', 'name email phone');

    return res.status(200).json({
      success: true,
      message: `Appointment status updated to "${appointment.status}".`,
      appointment,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  bookAppointment,
  getMyAppointments,
  getAllAppointments,
  cancelAppointment,
  updateAppointmentStatus,
};
