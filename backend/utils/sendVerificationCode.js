import { generateVerificationOtpEmailTemplate } from "./emailTemplates.js";
import { sendEmail } from "./sendEmail.js";

export async function sendVerificationCode(verificationCode, email) {
  try {
    const message = generateVerificationOtpEmailTemplate(verificationCode);

    // ✅ Await the sendEmail call to ensure completion
    await sendEmail({
      email: email,
      subject: "Verification Code (DigiLibrary)",
      message,
    });

    return true;
  } catch (error) {
    console.error("Error sending verification code:", error);
    throw error;
  }
}
