import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  'https://pkwlgywowvyztnbsvjff.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBrd2xneXdvd3Z5enRuYnN2amZmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcyNzg4MTIsImV4cCI6MjA4Mjg1NDgxMn0.qAkJanyOJ-DFqZ5oP9GdxbiFDLmEuJu0SeSjI5ymEs8'
);

async function test() {
  console.log('=== Testing email after Lovable deployment ===');
  try {
    const { data, error } = await supabase.functions.invoke('send-email', {
      body: {
        to: 'support@cybaemtech.com',
        sender_name: 'IT Support',
        reply_to: 'support@cybaemtech.com',
        system_email: true,
        subject: '[Nova ITSM] Email Fix Verified — ' + new Date().toISOString(),
        html: '<p>✅ If you received this email, the SendAsDenied SMTP fix is working! Ticket notification emails are now unblocked.</p>',
        email_type: 'diagnostic_test',
        module_source: 'itsm',
      }
    });
    console.log('Result:', JSON.stringify(data, null, 2));
    if (error) console.error('Error:', error);
    
    if (data?.success) {
      console.log('\n✅ EMAIL SENT SUCCESSFULLY! The fix is working.');
    } else {
      console.log('\n❌ Email still failing. Check the error above.');
    }
  } catch (e) {
    console.error('FAILED:', e.message);
  }
}

test().catch(err => console.error('Script error:', err));
