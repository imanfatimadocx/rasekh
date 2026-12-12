import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { requireAdmin } from "@/lib/admin-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { escapeHtml, siteUrl } from "@/lib/utils";

const resend = new Resend(process.env.RESEND_API_KEY);

function welcomeEmailHtml(
  fullName: string,
  email: string,
  password: string,
): string {
  const loginUrl = `${siteUrl()}/login`;
  const firstName = escapeHtml(fullName.split(" ")[0]);
  email = escapeHtml(email);
  password = escapeHtml(password);

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0"/>
<title>Welcome to Rasekh</title>
</head>
<body style="margin:0;padding:0;background-color:#f5efe6;font-family:'Helvetica Neue',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5efe6;padding:32px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.07);">

          <!-- Header -->
          <tr>
            <td style="background:#2d5a1b;padding:32px 40px;text-align:center;">
              <h1 style="margin:0;color:#f5efe6;font-size:28px;font-weight:700;letter-spacing:-0.5px;">Rasekh</h1>
              <p style="margin:6px 0 0;color:#a8c896;font-size:13px;font-style:italic;">Crack the Code. Break the Bias.</p>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:40px 40px 0;">
              <p style="margin:0 0 16px;color:#5c3317;font-size:22px;font-weight:700;">Assalamu Alaikum, ${firstName}!</p>
              <p style="margin:0 0 16px;color:#444;font-size:15px;line-height:1.7;">
                Welcome to <strong style="color:#2d5a1b;">Rasekh</strong> — your account has been created and you're all set to start learning. We're so excited to have you with us!
              </p>
              <p style="margin:0 0 24px;color:#444;font-size:15px;line-height:1.7;">
                Below are your login details. Please keep them safe and change your password after your first login.
              </p>
            </td>
          </tr>

          <!-- Credentials box -->
          <tr>
            <td style="padding:0 40px;">
              <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5efe6;border:1.5px solid #e8ddd0;border-radius:12px;margin-bottom:24px;">
                <tr>
                  <td style="padding:24px 28px;">
                    <p style="margin:0 0 6px;color:#2d5a1b;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1px;">Your Login Details</p>
                    <table width="100%" cellpadding="0" cellspacing="0" style="margin-top:14px;">
                      <tr>
                        <td style="padding:8px 0;border-bottom:1px solid #e8ddd0;color:#888;font-size:13px;width:40%;">Login URL</td>
                        <td style="padding:8px 0;border-bottom:1px solid #e8ddd0;">
                          <a href="${loginUrl}" style="color:#2d5a1b;font-weight:600;font-size:13px;text-decoration:none;">${loginUrl}</a>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding:8px 0;border-bottom:1px solid #e8ddd0;color:#888;font-size:13px;">Email</td>
                        <td style="padding:8px 0;border-bottom:1px solid #e8ddd0;color:#333;font-size:13px;font-weight:600;">${email}</td>
                      </tr>
                      <tr>
                        <td style="padding:8px 0;color:#888;font-size:13px;">Password</td>
                        <td style="padding:8px 0;">
                          <span style="background:#2d5a1b;color:#fff;font-family:monospace;font-size:14px;padding:4px 12px;border-radius:6px;letter-spacing:1px;">${password}</span>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- How to login -->
          <tr>
            <td style="padding:0 40px 24px;">
              <p style="margin:0 0 12px;color:#5c3317;font-size:14px;font-weight:700;">How to log in:</p>
              <ol style="margin:0;padding-left:20px;color:#555;font-size:14px;line-height:2;">
                <li>Click the login URL above</li>
                <li>Enter your email and password</li>
                <li>You'll have accessed your rasekh portal</li>
              </ol>
            </td>
          </tr>

          <!-- CTA Button -->
          <tr>
            <td style="padding:0 40px 32px;text-align:center;">
              <a href="${loginUrl}"
                style="display:inline-block;background:#2d5a1b;color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;padding:14px 40px;border-radius:10px;letter-spacing:0.3px;">
                Go to My Dashboard
              </a>
            </td>
          </tr>

          <!-- Divider -->
          <tr>
            <td style="padding:0 40px;">
              <hr style="border:none;border-top:1px solid #e8ddd0;margin:0 0 24px;" />
            </td>
          </tr>

          <!-- Footer note -->
          <tr>
            <td style="padding:0 40px 32px;">
              <p style="margin:0 0 12px;color:#888;font-size:13px;line-height:1.7;">
                If you have any questions, reach us on WhatsApp at <strong>03254888192</strong>.
              </p>
              <p style="margin:0;color:#888;font-size:13px;line-height:1.7;">
                May Allah put barakah in your learning journey.
              </p>
            </td>
          </tr>

          <!-- Footer bar -->
          <tr>
            <td style="background:#2d5a1b;padding:20px 40px;text-align:center;">
              <p style="margin:0;color:#a8c896;font-size:12px;">
                © ${new Date().getFullYear()} Rasekh · <a href="https://rasekh.pk" style="color:#a8c896;">rasekh.pk</a> · noreply@rasekh.pk
              </p>
              <p style="margin:6px 0 0;color:#a8c896;font-size:11px;">
                Empowering Muslim women through technology education.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function POST(req: NextRequest) {
  // Only admins with the "manage students" permission may create accounts.
  // (This endpoint used to accept anonymous requests.)
  const auth = await requireAdmin("manage_students");
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const full_name = typeof body.full_name === "string" ? body.full_name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!full_name || !email || !password) {
      return NextResponse.json(
        { error: "Name, email and password are required." },
        { status: 400 },
      );
    }
    if (full_name.length > 120 || phone.length > 30) {
      return NextResponse.json({ error: "Name or phone is too long." }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
    }
    if (password.length < 8 || password.length > 72) {
      return NextResponse.json(
        { error: "Password must be between 8 and 72 characters." },
        { status: 400 },
      );
    }

    const supabase = createAdminClient();

    // 1. Create auth user
    const { data: authData, error: authError } =
      await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
      });

    if (authError) {
      return NextResponse.json({ error: authError.message }, { status: 400 });
    }

    const userId = authData.user.id;

    // 2. Create profile (role is always "student" here)
    const { error: profileError } = await supabase.from("profiles").upsert({
      id: userId,
      full_name,
      email,
      phone: phone || null,
      role: "student",
    });

    if (profileError) {
      await supabase.auth.admin.deleteUser(userId);
      console.error("create-student profile error:", profileError.message);
      return NextResponse.json(
        { error: "Could not create the student profile." },
        { status: 500 },
      );
    }

    // 3. Send welcome email via Resend
    const { error: emailError } = await resend.emails.send({
      from: `Rasekh <noreply@rasekh.pk>`,
      to: email,
      subject: `Welcome to Rasekh, ${full_name.split(" ")[0]}! Your login details inside`,
      html: welcomeEmailHtml(full_name, email, password),
    });

    if (emailError) {
      console.error("Resend error:", emailError);
    }

    return NextResponse.json({
      success: true,
      userId,
      emailSent: !emailError,
    });
  } catch (err) {
    console.error("create-student error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
