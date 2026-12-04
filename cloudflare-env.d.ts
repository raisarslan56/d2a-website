declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    BUCKET?: R2Bucket;
    /** Hostinger Mail API token for info@d2a.pro (Worker secret). */
    MAIL_API_TOKEN?: string;
    /** Optional override of the sending mailbox resource ID. */
    MAIL_MAILBOX_ID?: string;
    /** Optional override of where inquiry notifications go. */
    MAIL_NOTIFY_TO?: string;
  }
}
