/**
 * Branded HTML email template for email verification.
 *
 * Renders a responsive, dark-mode-ready verification email
 * with ResumeForge branding and a prominent CTA button.
 */

/**
 * Build a branded HTML email for email verification.
 * @param verificationUrl - The full URL the user clicks to verify their email.
 * @returns Complete HTML string for the email body.
 */
export function buildVerificationEmailHTML(verificationUrl: string): string {
  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="light dark">
  <meta name="supported-color-schemes" content="light dark">
  <title>Verify your email - ResumeForge</title>
  <!--[if mso]>
  <noscript>
    <xml>
      <o:OfficeDocumentSettings>
        <o:PixelsPerInch>96</o:PixelsPerInch>
      </o:OfficeDocumentSettings>
    </xml>
  </noscript>
  <![endif]-->
  <style>
    :root {
      color-scheme: light dark;
    }
    body {
      margin: 0;
      padding: 0;
      -webkit-text-size-adjust: 100%;
      -ms-text-size-adjust: 100%;
    }
    table {
      border-spacing: 0;
      border-collapse: collapse;
    }
    td {
      padding: 0;
    }
    img {
      border: 0;
      line-height: 100%;
      text-decoration: none;
    }
    .wrapper {
      width: 100%;
      background-color: #f4f4f5;
    }
    .container {
      max-width: 560px;
      margin: 0 auto;
      padding: 40px 20px;
    }
    .card {
      background-color: #ffffff;
      border-radius: 12px;
      padding: 48px 40px;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
    }
    .brand {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      font-size: 20px;
      font-weight: 700;
      color: #18181b;
      letter-spacing: -0.02em;
      margin: 0 0 32px 0;
      text-align: center;
    }
    .heading {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      font-size: 24px;
      font-weight: 600;
      color: #18181b;
      line-height: 1.3;
      margin: 0 0 16px 0;
      text-align: center;
    }
    .body-text {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      font-size: 15px;
      color: #52525b;
      line-height: 1.6;
      margin: 0 0 32px 0;
      text-align: center;
    }
    .cta-wrapper {
      text-align: center;
      margin: 0 0 24px 0;
    }
    .cta-button {
      display: inline-block;
      background-color: #18181b;
      color: #ffffff !important;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      font-size: 15px;
      font-weight: 600;
      text-decoration: none;
      padding: 14px 32px;
      border-radius: 8px;
      letter-spacing: -0.01em;
    }
    .fallback {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      font-size: 12px;
      color: #a1a1aa;
      line-height: 1.5;
      margin: 0 0 8px 0;
      text-align: center;
    }
    .fallback-url {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      font-size: 12px;
      color: #71717a;
      word-break: break-all;
      text-align: center;
      margin: 0 0 32px 0;
    }
    .divider {
      border: none;
      border-top: 1px solid #e4e4e7;
      margin: 0 0 24px 0;
    }
    .footer {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      font-size: 12px;
      color: #a1a1aa;
      line-height: 1.5;
      text-align: center;
      margin: 0;
    }

    /* Dark mode support */
    @media (prefers-color-scheme: dark) {
      .wrapper {
        background-color: #09090b !important;
      }
      .card {
        background-color: #18181b !important;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3) !important;
      }
      .brand {
        color: #fafafa !important;
      }
      .heading {
        color: #fafafa !important;
      }
      .body-text {
        color: #a1a1aa !important;
      }
      .cta-button {
        background-color: #fafafa !important;
        color: #18181b !important;
      }
      .fallback {
        color: #71717a !important;
      }
      .fallback-url {
        color: #a1a1aa !important;
      }
      .divider {
        border-top-color: #27272a !important;
      }
      .footer {
        color: #52525b !important;
      }
    }
  </style>
</head>
<body>
  <div class="wrapper" role="article" aria-roledescription="email" aria-label="Verify your email" lang="en">
    <div class="container">
      <div class="card">
        <p class="brand">ResumeForge</p>
        <h1 class="heading">Verify your email</h1>
        <p class="body-text">
          Thanks for signing up! Click the button below to verify your email address and get started building standout resumes.
        </p>
        <div class="cta-wrapper">
          <a href="${verificationUrl}" class="cta-button" target="_blank" rel="noopener noreferrer">
            Verify Email Address
          </a>
        </div>
        <p class="fallback">If the button doesn't work, copy and paste this link:</p>
        <p class="fallback-url">${verificationUrl}</p>
        <hr class="divider">
        <p class="footer">
          This link expires in 24 hours. If you didn't create an account with ResumeForge, you can safely ignore this email.
        </p>
      </div>
    </div>
  </div>
</body>
</html>`;
}
