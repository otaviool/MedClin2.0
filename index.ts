import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://dlbyiifmjeqmuwrnfzgy.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRsYnlpaWZtamVxbXV3cm5memd5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU1MDkyNTUsImV4cCI6MjA5MTA4NTI1NX0.w-QRP3ZooGGsGK12YCm4MjtBVOc7P58SYw_LPXILrJ4';

export const supabase = createClient(supabaseUrl, supabaseKey);
