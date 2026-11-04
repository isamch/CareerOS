# CareerOS auth email templates

Branded HTML templates for every Supabase Auth email context used by CareerOS.
Each file is a complete template that can be pasted directly into the Supabase
Dashboard.

All templates are table-based, responsive, use inline styles, and include a dark-mode stylesheet for clients that support `prefers-color-scheme`.

## Where to paste them

Supabase Dashboard → **Authentication** → **Emails** → **Email Templates**.

For each row below, open the matching template, paste the subject and the full
contents of the file, then save.

| Supabase template | Subject | File |
| --- | --- | --- |
| Confirm signup | `Confirm your CareerOS email` | `confirm-signup.html` |
| Invite user | `You're invited to CareerOS` | `invite.html` |
| Magic link | `Your CareerOS sign-in link` | `magic-link.html` |
| Reset password (Recovery) | `Reset your CareerOS password` | `reset-password.html` |
| Change email address | `Confirm your new CareerOS email` | `change-email.html` |
| Reauthentication | `Your CareerOS verification code` | `reauthentication.html` |

Security notification templates (enabled in Supabase Auth → Emails):

| Supabase template | Subject | File |
| --- | --- | --- |
| Password changed | `Your CareerOS password was changed` | `password-changed-notification.html` |
| Email changed | `Your CareerOS email was changed` | `email-changed-notification.html` |
| Phone changed | `Your CareerOS phone number was changed` | `phone-changed-notification.html` |
| Sign-in method linked | `A new sign-in method was linked to your CareerOS account` | `identity-linked-notification.html` |
| Sign-in method removed | `A sign-in method was removed from your CareerOS account` | `identity-unlinked-notification.html` |
| Verification method added | `A new verification method was added to your CareerOS account` | `mfa-factor-enrolled-notification.html` |
| Verification method removed | `A verification method was removed from your CareerOS account` | `mfa-factor-unenrolled-notification.html` |

Only the **Password changed** security notification is enabled. The other security notifications are kept as ready-to-use templates but disabled until the related features exist (email change, phone auth, OAuth identity linking, MFA).

The change-email template is kept in the repository, but the app does not expose
an email-change option: the account email is fixed.

The files use Supabase's built-in Go template variables:

- `{{ .TokenHash }}` — used by confirm-signup, invite, magic-link and recovery custom links
- `{{ .ConfirmationURL }}` — used by the change-email template
- `{{ .Token }}` — 6-digit OTP (used by reauthentication)
- `{{ .SiteURL }}` — project Site URL
- `{{ .Email }}`, `{{ .NewEmail }}`, `{{ .OldEmail }}` — account email context
- `{{ .Provider }}`, `{{ .FactorType }}`, `{{ .OldPhone }}`, `{{ .Phone }}` — security notification context

The confirm-signup template links to
`{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=signup&next=/dashboard`.
Email verification must be enabled: `mailer_autoconfirm=false` in Supabase Auth.
The `/auth/confirm` page verifies only after the user clicks the button, so email
link scanners cannot consume the signup token.

The reset-password template links to
`{{ .SiteURL }}/reset-password?token_hash={{ .TokenHash }}&type=recovery` instead
of Supabase's verify endpoint. The `/reset-password` page verifies the token only
when the user submits the form, so email link scanners (Gmail, Outlook) cannot
consume the link before the user clicks it. The recovery session is kept in
memory and is never written to cookies, so opening a reset link does not sign
the user in on other tabs.

Do not rename these variables.

## Required Supabase settings

1. **Authentication → URL Configuration**
   - Site URL: your production URL, e.g. `https://careeros.example.com`
   - Redirect URLs: add `https://careeros.example.com/reset-password` and
     `http://localhost:3000/reset-password` for local testing.

2. **Authentication → Emails → SMTP Settings**
   - The built-in Supabase SMTP is for testing only and can only deliver to
     pre-authorized addresses. For real users, enable custom SMTP (Resend,
     SendGrid, Brevo, Mailgun, Postmark, etc.) and use a verified sender domain.
   - Keep auth emails separate from marketing emails.

3. **Authentication → Emails → Security notifications** (optional)
   - Enable the password-changed / email-changed notifications so users are
     warned about sensitive account changes. They can use a short version of
     the same card layout without a call-to-action button.

## Gmail SMTP (quick testing / portfolio)

Gmail works through a Google **App Password** (2-Step Verification required).
This is fine for testing and low-volume personal projects; for production use a
domain-based provider such as Resend or Brevo.

1. Create the app password at <https://myaccount.google.com/apppasswords>.
2. Add it locally: `cp .env.smtp.example .env.smtp.local`, then fill
   `SMTP_APP_PASSWORD` **inside single quotes** (the file is git-ignored), e.g.
   `SMTP_APP_PASSWORD='xxxx xxxx xxxx xxxx'`.
3. Create a Supabase personal access token at
   <https://supabase.com/dashboard/account/tokens>. It needs the
   `auth_config_write` and `project_admin_write` scopes (or full access).
4. Run:

   ```bash
   SUPABASE_ACCESS_TOKEN='sbp_...' npm run setup:smtp
   ```

   Or enter the values manually in Supabase → **Authentication → Emails →
   SMTP Settings**:

   | Field | Value |
   | --- | --- |
   | Sender email | your Gmail address |
   | Sender name | `CareerOS` |
   | Host | `smtp.gmail.com` |
   | Port | `465` |
   | Username | your Gmail address |
   | Password | the 16-character app password |

5. Paste the six templates from this folder into the Templates tab.

The sender email can be changed later, but Gmail only allows the authenticated
account or an alias verified under Gmail → Settings → Accounts → **Send mail
as**. A custom domain sender such as `noreply@yourdomain.com` needs Resend,
Brevo, SendGrid or another domain-verified provider.

## Management API note

Updating `mailer_templates_*_content` alone is not enough. The matching
`mailer_templates_custom_contents` flag (and `mailer_subjects_custom_contents`
for subjects) must also be `true`, otherwise Auth keeps serving the previous
template. Apply the content and the flags in the same PATCH request.

## Full control from code (optional)

Dashboard templates are enough if you only need branded copy. If you want React
Email components, localization, delivery logs or a fallback provider, use the
Supabase **Send Email Hook** instead:

1. Create a Supabase Edge Function (for example `send-email`) that verifies the
   hook signature with `SEND_EMAIL_HOOK_SECRET`.
2. Render a template per `email_data.email_action_type`: `signup`, `invite`,
   `magiclink`, `recovery`, `email_change`, `reauthentication` (plus the
   security notification action types).
3. Send through Resend/Postmark/SendGrid with a verified domain.
4. Deploy with `supabase functions deploy send-email --no-verify-jwt`.
5. In Supabase Dashboard → **Authentication → Auth Hooks**, create a
   **Send Email** hook pointing at the function URL.

With the hook enabled, Supabase stops using SMTP for auth emails and the Edge
Function owns the whole sending pipeline. The templates in this folder remain a
useful copy/design source for that function.

## Preview

Open any `.html` file in a browser to preview the layout. Template variables
such as `{{ .ConfirmationURL }}` will appear literally until Supabase renders the
email with real values.
