import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Blood type compatibility matrix
const BLOOD_COMPATIBILITY: Record<string, string[]> = {
  'O-': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
  'O+': ['O+', 'A+', 'B+', 'AB+'],
  'A-': ['A-', 'A+', 'AB-', 'AB+'],
  'A+': ['A+', 'AB+'],
  'B-': ['B-', 'B+', 'AB-', 'AB+'],
  'B+': ['B+', 'AB+'],
  'AB-': ['AB-', 'AB+'],
  'AB+': ['AB+'],
};

interface Donor {
  id: string;
  user_id: string;
  organ_type: string;
  blood_type: string;
  is_available: number | string;
  location: string;
  health_status: string;
}

interface Recipient {
  id: string;
  user_id: string;
  organ_needed: string;
  blood_type: string;
  urgency_level: string;
  location: string;
  time_on_waitlist: number;
}

/**
 * Calculate compatibility score between donor and recipient
 */
function calculateCompatibilityScore(donor: Donor, recipient: Recipient): number {
  let score = 0;

  // Extract blood types
  const donorBloodType = (donor.blood_type || '').trim();
  const recipientBloodType = (recipient.blood_type || '').trim();

  // Blood type compatibility (highest priority) - 40 points
  if (donorBloodType && recipientBloodType) {
    const compatibleTypes = BLOOD_COMPATIBILITY[donorBloodType] || [];
    if (compatibleTypes.includes(recipientBloodType)) {
      score += 40;
      // Perfect blood type match bonus
      if (donorBloodType === recipientBloodType) {
        score += 10;
      }
    } else {
      return 0; // Not compatible
    }
  }

  // Urgency level - 30 points
  const urgencyScores: Record<string, number> = {
    'critical': 30,
    'high': 20,
    'medium': 10,
    'low': 5,
  };
  const urgency = (recipient.urgency_level || '').toLowerCase();
  score += urgencyScores[urgency] || 0;

  // Time on waitlist - 20 points (max 20 for >365 days)
  const timeOnWaitlist = recipient.time_on_waitlist || 0;
  const waitlistScore = Math.min(20, (timeOnWaitlist / 365) * 20);
  score += waitlistScore;

  // Location proximity (same location) - 10 points
  const donorLocation = (donor.location || '').toLowerCase().trim();
  const recipientLocation = (recipient.location || '').toLowerCase().trim();
  if (donorLocation && recipientLocation && donorLocation === recipientLocation) {
    score += 10;
  }

  return Math.round(score);
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    console.log('🔄 Starting organ matching algorithm...');

    // Fetch available donors
    const { data: donors, error: donorsError } = await supabase
      .from('donors')
      .select('*')
      .or('is_available.eq.1,is_available.eq.true');

    if (donorsError) throw donorsError;

    // Fetch waiting recipients
    const { data: recipients, error: recipientsError } = await supabase
      .from('recipients')
      .select('*')
      .eq('match_status', 'waiting');

    if (recipientsError) throw recipientsError;

    console.log(`📊 Found ${donors?.length || 0} available donors and ${recipients?.length || 0} waiting recipients`);

    if (!donors || donors.length === 0) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'No available donors found',
          matches: [],
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!recipients || recipients.length === 0) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'No waiting recipients found',
          matches: [],
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Find matches
    const matches = [];
    const matchedRecipients = new Set<string>();

    for (const recipient of recipients as Recipient[]) {
      if (matchedRecipients.has(recipient.id)) continue;

      let bestMatch = null;
      let bestScore = 0;

      for (const donor of donors as Donor[]) {
        // Check organ type match
        const donorOrgan = (donor.organ_type || '').toLowerCase().trim();
        const recipientOrgan = (recipient.organ_needed || '').toLowerCase().trim();

        if (!donorOrgan || !recipientOrgan || donorOrgan !== recipientOrgan) {
          continue;
        }

        const score = calculateCompatibilityScore(donor, recipient);

        if (score > bestScore && score >= 50) { // Minimum score threshold
          bestScore = score;
          bestMatch = donor;
        }
      }

      if (bestMatch && bestScore >= 50) {
        // Check if match already exists
        const { data: existingMatch, error: checkError } = await supabase
          .from('organ_matches')
          .select('id')
          .eq('donor_id', bestMatch.id)
          .eq('recipient_id', recipient.id)
          .single();

        if (!checkError && !existingMatch) {
          // Create new match
          const matchId = `match_${crypto.randomUUID()}`;
          const { error: insertError } = await supabase
            .from('organ_matches')
            .insert({
              id: matchId,
              donor_id: bestMatch.id,
              recipient_id: recipient.id,
              organ_type: recipient.organ_needed,
              compatibility_score: bestScore,
              status: 'pending',
            });

          if (!insertError) {
            // Create notifications for both parties
            const notificationId1 = `notif_${crypto.randomUUID()}`;
            const notificationId2 = `notif_${crypto.randomUUID()}`;

            await Promise.all([
              supabase.from('notifications').insert({
                id: notificationId1,
                user_id: bestMatch.user_id,
                title: 'New Organ Match Found',
                message: `A potential recipient has been matched with your organ donation with ${bestScore}% compatibility.`,
                type: 'match',
                related_id: matchId,
                is_read: 0,
              }),
              supabase.from('notifications').insert({
                id: notificationId2,
                user_id: recipient.user_id,
                title: 'Organ Match Available',
                message: `A compatible organ donor has been matched for you with ${bestScore}% compatibility.`,
                type: 'match',
                related_id: matchId,
                is_read: 0,
              }),
            ]);

            matches.push({
              id: matchId,
              donor_id: bestMatch.id,
              recipient_id: recipient.id,
              compatibility_score: bestScore,
            });

            matchedRecipients.add(recipient.id);
            console.log(`✅ Match created: ${matchId} (score: ${bestScore}%)`);
          }
        }
      }
    }

    const successMessage = matches.length === 0
      ? 'Matching algorithm completed, but no compatible matches were found.'
      : `Successfully created ${matches.length} new match${matches.length !== 1 ? 'es' : ''} with notifications sent.`;

    console.log(`✅ Matching completed: ${matches.length} matches created`);

    return new Response(
      JSON.stringify({
        success: matches.length > 0 || recipients.length === 0,
        message: successMessage,
        matches,
        totalDonors: donors.length,
        totalRecipients: recipients.length,
        matchesCreated: matches.length,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('❌ Matching algorithm error:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message,
        matches: [],
      }),
      {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
