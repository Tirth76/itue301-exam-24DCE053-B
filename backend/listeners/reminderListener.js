const appointmentEvents = require('../events/appointmentEvents');

/**
 * Simulates sending an asynchronous SMS reminder (2-second delay)
 * without blocking the HTTP response lifecycle.
 */
const sendSmsReminder = ({ appointmentNo, doctorName, date, timeSlot }) => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({ appointmentNo, doctorName, date, timeSlot });
    }, 2000);
  });
};

appointmentEvents.on('appointment-booked', async (payload) => {
  const startTime = new Date().toISOString();
  console.log(
    `[REMINDER] start | ${startTime} | Sending SMS reminder for ${payload.appointmentNo} (${payload.doctorName}, ${payload.timeSlot})`
  );

  try {
    await sendSmsReminder(payload);
    const doneTime = new Date().toISOString();
    console.log(
      `[REMINDER] done  | ${doneTime} | SMS reminder sent for ${payload.appointmentNo}`
    );
  } catch (err) {
    console.error(
      `[REMINDER] error | ${new Date().toISOString()} | Failed for ${payload?.appointmentNo}: ${err.message}`
    );
  }
});
