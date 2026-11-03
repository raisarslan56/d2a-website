import { z } from 'zod';
export const inquirySchema = z.object({
  name:z.string().trim().min(2,'Please enter your name.').max(100),
  email:z.string().trim().email('Please enter a valid email.').max(254),
  company:z.string().trim().max(150).default(''),
  services:z.array(z.enum(['Data science','Analytics & BI','Data engineering','Machine learning','AI & automation','Help me decide'])).min(1).max(6),
  description:z.string().trim().min(30,'Tell us a little more (at least 30 characters).').max(4000),
  timeline:z.enum(['Exploring options','Within a month','1–3 months','Flexible']),
  budget:z.enum(['Let’s discuss','Under $2,000','$2,000–$5,000','$5,000–$10,000','$10,000+']),
  consent:z.literal(true),
});
