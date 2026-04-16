require('dotenv').config({ path: require('path').join(__dirname, '..', '..', '.env') });
const { getDb, initDatabase } = require('./init');

function seed() {
  initDatabase();
  const db = getDb();

  console.log('Seeding training examples...');

  const examples = [
    {
      original_email: `Hi Max,

I wanted to reach out about a potential partnership between our companies. We're impressed with Gamify's platform and think there could be great synergy with our user engagement tools.

Would you be available for a 30-minute call this week to discuss?

Best,
Sarah Chen
VP Partnerships, EngageTech`,
      original_subject: 'Partnership Opportunity - EngageTech x Gamify',
      original_sender: 'sarah@engagetech.com',
      drafted_reply: `Hi Sarah,

Thanks for reaching out! I'm definitely interested in exploring potential synergies between Gamify and EngageTech.

I'd be happy to set up a call this week. I'm available Thursday or Friday afternoon (PST). Would either of those work for you?

Looking forward to the conversation.

Best,
Max`,
      final_sent_version: null,
      feedback_rating: 1,
      feedback_text: 'Good tone, appropriate length',
      category: 'Partnership',
      tone: 'professional',
    },
    {
      original_email: `Hey Max,

Quick question - I'm having trouble integrating the Gamify SDK into our React Native app. The documentation mentions a initGamify() function but I keep getting an undefined error. Running version 2.3.1.

Thanks,
Dev Team at AppCo`,
      original_subject: 'SDK Integration Issue - React Native',
      original_sender: 'dev@appco.com',
      drafted_reply: `Hey there,

Thanks for reaching out about the SDK issue. The initGamify() error in React Native is usually caused by the native modules not being properly linked.

Could you try the following:
1. Run \`npx react-native link gamify-sdk\`
2. For iOS, run \`cd ios && pod install\`
3. Rebuild the app from scratch (not just a hot reload)

If you're still seeing the issue after that, could you share the full error log? That'll help me pinpoint exactly what's going on.

Best,
Max`,
      final_sent_version: null,
      feedback_rating: 1,
      feedback_text: 'Technical and helpful, good steps',
      category: 'Support',
      tone: 'friendly',
    },
    {
      original_email: `Max,

Following up on our pricing discussion. We'd like to move forward with the Enterprise plan for 500 seats. Can you send over the contract?

Also, is there any flexibility on the annual pricing if we commit to a 2-year term?

Regards,
Tom Wilson
CTO, MegaCorp`,
      original_subject: 'Re: Enterprise Plan - Moving Forward',
      original_sender: 'tom@megacorp.com',
      drafted_reply: `Hi Tom,

Great news! I'm excited to move forward with the Enterprise plan.

I'll have our team prepare the contract for 500 seats and send it over by end of day tomorrow. Regarding the 2-year commitment, we can definitely offer a 15% discount on the annual rate for a multi-year agreement.

I'll include both pricing options in the contract for your review.

Best regards,
Max`,
      final_sent_version: null,
      feedback_rating: 1,
      feedback_text: 'Professional sales response, good on the discount offer',
      category: 'Sales',
      tone: 'professional',
    },
    {
      original_email: `Hi team,

Reminder that the Q4 planning meeting is tomorrow at 2pm. Please come prepared with your department OKRs and any budget requests for next quarter.

See you there,
Jen`,
      original_subject: 'Q4 Planning Meeting Tomorrow',
      original_sender: 'jen@gamify.com',
      drafted_reply: `Thanks for the reminder, Jen! I'll have the product team's OKRs and budget requests ready. See you at 2pm.`,
      final_sent_version: null,
      feedback_rating: 1,
      feedback_text: 'Concise and appropriate for internal email',
      category: 'Internal',
      tone: 'concise',
    },
    {
      original_email: `Dear Max,

I'm a Computer Science student at Stanford and a big fan of Gamify. I'm working on my thesis about gamification in enterprise software and would love to interview someone from your team.

Would it be possible to schedule a 20-minute interview? I can work around your schedule.

Thank you so much,
Alex Rodriguez`,
      original_subject: 'Academic Research Interview Request',
      original_sender: 'arodriguez@stanford.edu',
      drafted_reply: `Hi Alex,

Thanks for reaching out, and congrats on your thesis topic! Gamification in enterprise software is a fascinating area, and we'd be happy to help with your research.

I'd be glad to do a 20-minute interview. I'm generally available Tuesdays and Thursdays after 3pm PST. Feel free to pick a time that works for you and send over a calendar invite.

If it would be helpful, I can also connect you with our Head of Product who has some great insights on the enterprise side.

Best of luck with your thesis!

Max`,
      final_sent_version: null,
      feedback_rating: 1,
      feedback_text: 'Warm, helpful, offers extra value',
      category: 'Other',
      tone: 'friendly',
    },
  ];

  const stmt = db.prepare(`
    INSERT INTO training_examples
      (original_email, original_subject, original_sender, drafted_reply,
       final_sent_version, feedback_rating, feedback_text, category, tone)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertMany = db.transaction((rows) => {
    for (const ex of rows) {
      stmt.run(
        ex.original_email,
        ex.original_subject,
        ex.original_sender,
        ex.drafted_reply,
        ex.final_sent_version,
        ex.feedback_rating,
        ex.feedback_text,
        ex.category,
        ex.tone
      );
    }
  });

  // Clear existing and re-seed
  db.prepare('DELETE FROM training_examples').run();
  insertMany(examples);

  // Set default signature
  db.prepare(`
    INSERT INTO settings (key, value) VALUES ('signature', ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value
  `).run('Best regards,\nMax\nGamify | max@gamify.com');

  console.log(`Seeded ${examples.length} training examples`);
  console.log('Done!');
}

seed();
