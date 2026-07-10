import nodemailer from 'nodemailer';

const createTransporter = async () => {
  const isSmtpConfigured = !!(
    process.env.SMTP_HOST &&
    process.env.SMTP_PORT &&
    process.env.SMTP_USER &&
    process.env.SMTP_PASS
  );

  if (isSmtpConfigured) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT, 10),
      secure: process.env.SMTP_SECURE === 'true', // Use SSL/TLS
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  // Developer logging console fallback
  return {
    sendMail: async (mailOptions) => {
      console.log('\n========= DEVELOPMENT MOCK EMAIL =========');
      console.log(`To:      ${mailOptions.to}`);
      console.log(`Subject: ${mailOptions.subject}`);
      console.log(`Content: ${mailOptions.text}`);
      console.log('==========================================\n');
      return { messageId: `mock-id-${Math.round(Math.random() * 1e12)}` };
    },
  };
};

/**
 * Send template notification email to a student or staff
 */
export const sendNotificationEmail = async (to, subject, title, body, ctaLink) => {
  try {
    const transporter = await createTransporter();

    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; background-color: #ffffff;">
        <div style="background: linear-gradient(135deg, #6366f1 0%, #4f46e5 100%); color: #ffffff; padding: 28px; text-align: center;">
          <h1 style="margin: 0; font-size: 26px; font-weight: 800; letter-spacing: -0.5px;">ResolveX</h1>
          <p style="margin: 6px 0 0 0; font-size: 14px; opacity: 0.9;">Smart Campus Complaint Portal</p>
        </div>
        <div style="padding: 32px 24px; color: #1e293b;">
          <h2 style="margin-top: 0; color: #0f172a; font-size: 18px; font-weight: 700; line-height: 1.4;">${title}</h2>
          <p style="font-size: 15px; line-height: 1.6; color: #475569; margin-top: 12px;">${body}</p>
          
          ${
            ctaLink
              ? `
            <div style="text-align: center; margin: 32px 0 24px 0;">
              <a href="${ctaLink}" style="background-color: #4f46e5; color: #ffffff; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; display: inline-block; box-shadow: 0 4px 6px -1px rgba(79, 70, 229, 0.2);">
                View Complaint Timeline
              </a>
            </div>
            `
              : ''
          }
          
          <hr style="border: 0; border-top: 1px solid #f1f5f9; margin: 28px 0;" />
          <p style="font-size: 12px; color: #94a3b8; text-align: center; margin: 0; line-height: 1.5;">
            This is an automated operational email from the campus administration portal.
            Please do not reply directly to this mail.
          </p>
        </div>
      </div>
    `;

    const info = await transporter.sendMail({
      from: `"ResolveX Portal" <${process.env.SMTP_USER || 'no-reply@resolvex.edu'}>`,
      to,
      subject: `ResolveX: ${subject}`,
      text: `${title}\n\n${body}\n\nPortal URL: ${ctaLink || 'N/A'}`,
      html,
    });

    return !!info.messageId;
  } catch (error) {
    console.error('Email Dispatch Failure:', error.message);
    return false;
  }
};
