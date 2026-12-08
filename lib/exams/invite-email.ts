const colors = {
  page: "#f5f3f6",
  card: "#ffffff",
  ink: "#2a222b",
  muted: "#655d67",
  subtle: "#837a85",
  border: "#e5e1e5",
  purple900: "#5c2e6b",
  purple800: "#753a88",
  purple600: "#a25fba",
  purple300: "#eccffa",
  purple100: "#f9f2fd",
  purple25: "#fdfbfe",
  surface: "#faf9fb",
};

const fontStack = "'Helvetica Neue', Helvetica, Arial, sans-serif";

export type ExamInviteEmailInput = {
  title: string;
  subject: string;
  description: string | null;
  durationMinutes: number;
  questionCount: number;
  requireCamera: boolean;
  autoSubmitOnLeave: boolean;
  graceSeconds: number;
  requireGazeCheck: boolean;
  lookAwayGraceSeconds: number;
  examUrl: string;
  message?: string | null;
};

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

function proctoringNotice(input: ExamInviteEmailInput) {
  const rules: string[] = [];
  if (input.requireCamera) {
    rules.push("Keep your camera on and your face visible for the whole exam.");
  }
  if (input.requireCamera && input.requireGazeCheck) {
    rules.push(
      `Look at the screen. Looking away sounds an alarm; after three warnings a ${input.lookAwayGraceSeconds}-second countdown submits the exam.`,
    );
  }
  if (input.autoSubmitOnLeave) {
    rules.push(
      `Stay on the exam page. If you switch tabs or leave, it submits automatically after a ${input.graceSeconds}-second grace period.`,
    );
  }
  if (rules.length === 0) {
    rules.push("This exam has no proctoring rules. Take it in a quiet place.");
  }
  return rules;
}

export function renderExamInviteEmail(input: ExamInviteEmailInput) {
  const title = escapeHtml(input.title);
  const subject = escapeHtml(input.subject);
  const url = escapeHtml(input.examUrl);
  const description = input.description?.trim()
    ? escapeHtml(input.description.trim())
    : null;
  const message = input.message?.trim()
    ? escapeHtml(input.message.trim()).replace(/\n/g, "<br />")
    : null;
  const notice = proctoringNotice(input);

  const stat = (label: string, value: string) => `
              <td style="width:50%;padding:14px 16px;vertical-align:top;">
                <div style="font-family:${fontStack};font-size:11px;line-height:16px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${colors.purple600};">${label}</div>
                <div style="font-family:${fontStack};font-size:18px;line-height:24px;font-weight:600;color:${colors.ink};margin-top:4px;">${value}</div>
              </td>`;

  const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="color-scheme" content="light" />
    <title>${title}</title>
  </head>
  <body style="margin:0;padding:0;background-color:${colors.page};">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">You're invited to take ${title}. Your exam is ready when you are.</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:${colors.page};">
      <tr>
        <td align="center" style="padding:40px 16px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;">
            <tr>
              <td style="padding:0 4px 20px;">
                <span style="font-family:${fontStack};font-size:18px;line-height:24px;font-weight:700;color:${colors.ink};letter-spacing:-0.01em;">exam<span style="color:${colors.purple600};">_</span>buddy</span>
              </td>
            </tr>
            <tr>
              <td style="background-color:${colors.card};border:1px solid ${colors.border};border-radius:16px;overflow:hidden;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                  <tr>
                    <td style="background-color:${colors.purple900};padding:36px 36px 32px;">
                      <div style="font-family:${fontStack};font-size:12px;line-height:16px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${colors.purple300};">You're invited to an exam</div>
                      <h1 style="font-family:${fontStack};font-size:30px;line-height:36px;font-weight:600;letter-spacing:-0.02em;color:#ffffff;margin:12px 0 0;">${title}</h1>
                      <div style="font-family:${fontStack};font-size:14px;line-height:20px;color:${colors.purple300};margin-top:10px;">${subject}</div>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:32px 36px 8px;">
                      ${
                        description
                          ? `<p style="font-family:${fontStack};font-size:15px;line-height:24px;color:${colors.muted};margin:0 0 24px;">${description}</p>`
                          : ""
                      }
                      ${
                        message
                          ? `<div style="background-color:${colors.purple25};border-left:3px solid ${colors.purple600};border-radius:8px;padding:16px 18px;margin:0 0 24px;">
                        <div style="font-family:${fontStack};font-size:11px;line-height:16px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${colors.purple600};margin-bottom:6px;">A note from your instructor</div>
                        <div style="font-family:${fontStack};font-size:15px;line-height:24px;color:${colors.ink};">${message}</div>
                      </div>`
                          : ""
                      }
                      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:${colors.surface};border:1px solid ${colors.border};border-radius:12px;">
                        <tr>${stat("Duration", escapeHtml(`${input.durationMinutes} min`))}${stat("Questions", escapeHtml(plural(input.questionCount, "question")))}
                        </tr>
                      </table>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:20px 36px 8px;">
                      <div style="background-color:${colors.purple100};border:1px solid ${colors.purple300};border-radius:12px;padding:18px 20px;">
                        <div style="font-family:${fontStack};font-size:14px;line-height:20px;font-weight:600;color:${colors.purple800};margin-bottom:8px;">Before you begin</div>
                        ${notice
                          .map(
                            (rule) =>
                              `<div style="font-family:${fontStack};font-size:14px;line-height:22px;color:${colors.muted};padding-left:14px;text-indent:-14px;margin-bottom:4px;">&bull;&nbsp;&nbsp;${escapeHtml(rule)}</div>`,
                          )
                          .join("")}
                      </div>
                    </td>
                  </tr>
                  <tr>
                    <td align="center" style="padding:28px 36px 12px;">
                      <a href="${url}" style="display:inline-block;background-color:${colors.ink};color:${colors.surface};font-family:${fontStack};font-size:15px;line-height:20px;font-weight:600;text-decoration:none;padding:14px 32px;border-radius:999px;">Start exam</a>
                    </td>
                  </tr>
                  <tr>
                    <td align="center" style="padding:0 36px 36px;">
                      <p style="font-family:${fontStack};font-size:12px;line-height:18px;color:${colors.subtle};margin:0;">Button not working? Copy this link into your browser:<br />
                        <a href="${url}" style="color:${colors.purple800};word-break:break-all;">${url}</a>
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:24px 4px 0;">
                <p style="font-family:${fontStack};font-size:12px;line-height:18px;color:${colors.subtle};margin:0;">You're getting this email because an instructor added you to this exam on exam_buddy. Sign in with your student account to begin.</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const text = [
    `You're invited to an exam: ${input.title}`,
    input.subject,
    "",
    input.description?.trim() ?? "",
    message ? `\nA note from your instructor:\n${input.message?.trim()}` : "",
    "",
    `Duration: ${input.durationMinutes} min`,
    `Questions: ${plural(input.questionCount, "question")}`,
    "",
    "Before you begin:",
    ...notice.map((rule) => `- ${rule}`),
    "",
    `Start exam: ${input.examUrl}`,
  ]
    .filter((line, index, lines) => !(line === "" && lines[index - 1] === ""))
    .join("\n");

  return { html, text };
}
