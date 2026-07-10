import { GoogleGenerativeAI } from '@google/generative-ai';

// Initialize Gemini API Client
const getGeminiClient = () => {
  if (process.env.GEMINI_API_KEY) {
    return new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  }
  return null;
};

// Available categories
const CATEGORIES = [
  'Hostel', 'Classroom', 'WiFi & Internet', 'Library', 'Laboratory',
  'Transportation', 'Cafeteria', 'Water Supply', 'Electricity', 'Security',
  'Sanitation', 'Sports Facilities', 'Parking', 'Medical Facilities', 'Other'
];

/**
 * Fallback Regex Rules Engine for Triage
 */
const fallbackTriage = (title = '', description = '') => {
  const text = `${title} ${description}`.toLowerCase();
  
  // 1. Detect Category
  let category = 'Other';
  if (text.includes('wifi') || text.includes('internet') || text.includes('net ') || text.includes('router') || text.includes('connection')) {
    category = 'WiFi & Internet';
  } else if (text.includes('hostel') || text.includes('room') || text.includes('dorm') || text.includes('warden') || text.includes('mess')) {
    if (text.includes('food') || text.includes('canteen') || text.includes('lunch') || text.includes('breakfast')) {
      category = 'Cafeteria';
    } else {
      category = 'Hostel';
    }
  } else if (text.includes('classroom') || text.includes('bench') || text.includes('projector') || text.includes('blackboard') || text.includes('desk')) {
    category = 'Classroom';
  } else if (text.includes('library') || text.includes('book') || text.includes('reading room')) {
    category = 'Library';
  } else if (text.includes('laboratory') || text.includes('lab ') || text.includes('experiment') || text.includes('equipment')) {
    category = 'Laboratory';
  } else if (text.includes('bus') || text.includes('transport') || text.includes('shuttle')) {
    category = 'Transportation';
  } else if (text.includes('canteen') || text.includes('cafeteria') || text.includes('food')) {
    category = 'Cafeteria';
  } else if (text.includes('water') || text.includes('leak') || text.includes('tap') || text.includes('drinking')) {
    category = 'Water Supply';
  } else if (text.includes('electricity') || text.includes('power') || text.includes('fuse') || text.includes('spark') || text.includes('light') || text.includes('fan') || text.includes('ac')) {
    category = 'Electricity';
  } else if (text.includes('security') || text.includes('guard') || text.includes('theft') || text.includes('stolen') || text.includes('gate') || text.includes('cctv')) {
    category = 'Security';
  } else if (text.includes('clean') || text.includes('dustbin') || text.includes('waste') || text.includes('sanitation') || text.includes('toilet') || text.includes('washroom') || text.includes('garbage')) {
    category = 'Sanitation';
  } else if (text.includes('sports') || text.includes('gym') || text.includes('court') || text.includes('playground') || text.includes('football') || text.includes('cricket')) {
    category = 'Sports Facilities';
  } else if (text.includes('parking') || text.includes('bike') || text.includes('car') || text.includes('cycle')) {
    category = 'Parking';
  } else if (text.includes('medical') || text.includes('health') || text.includes('clinic') || text.includes('doctor') || text.includes('medicine') || text.includes('first aid')) {
    category = 'Medical Facilities';
  }

  // 2. Detect Priority
  let priority = 'medium';
  const criticalKeywords = ['sparking', 'fire', 'shock', 'stolen', 'theft', 'injury', 'medical emergency', 'harassment', 'leakage next to wires', 'wire sparking'];
  const highKeywords = ['leakage', 'flooding', 'no water', 'no power', 'wifi down', 'exam', 'broken lock', 'blackout', 'shattered window'];
  const lowKeywords = ['light bulb flicker', 'dusty room', 'book misplaced', 'slow speed', 'squeaky door'];

  if (criticalKeywords.some(kw => text.includes(kw))) {
    priority = 'critical';
  } else if (highKeywords.some(kw => text.includes(kw))) {
    priority = 'high';
  } else if (lowKeywords.some(kw => text.includes(kw))) {
    priority = 'low';
  }

  // 3. Generate Summary
  const summary = title.length > 50 ? `${title.substring(0, 47)}...` : title;

  // 4. Smart Recommendation
  let recommendation = 'Issue has been registered. Staff will examine the site and update status.';
  if (category === 'WiFi & Internet') {
    recommendation = 'Check router indicator lights, restart adapter, or verify campus intranet credentials.';
  } else if (category === 'Electricity') {
    recommendation = 'Ensure main trip switches are not offline. Refrain from operating sparking appliances.';
  } else if (category === 'Water Supply') {
    recommendation = 'Locate source shut-off valves to prevent flooring damage until maintenance arrive.';
  } else if (category === 'Security') {
    recommendation = 'Avoid touching potential incident locations. Contact campus security hotline immediately.';
  }

  return { category, priority, summary, recommendation };
};

/**
 * AI-powered Complaint Analyzer (Gemini API with Regex fallback)
 */
export const analyzeComplaint = async (title = '', description = '') => {
  const fallback = fallbackTriage(title, description);
  const genAI = getGeminiClient();

  if (!genAI) {
    console.log('Gemini API key is not configured. Returning fallback rules engine response.');
    return fallback;
  }

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const prompt = `
      You are ResolveX AI, an assistant for campus complaint management. Analyze the following complaint:
      Title: "${title}"
      Description: "${description}"

      Tasks:
      1. Classify the category into exactly one of: [${CATEGORIES.join(', ')}].
      2. Detect the priority: select exactly one of ['low', 'medium', 'high', 'critical']. Keep in mind safety risks are critical, service outages are high, minor bugs are low.
      3. Create a short one-sentence summary (max 10 words) of the complaint.
      4. Generate a quick smart suggestion or recommendation for troubleshooting or initial actions.

      Return the result ONLY as a JSON string with the following schema:
      {
        "category": "String",
        "priority": "low" | "medium" | "high" | "critical",
        "summary": "String",
        "recommendation": "String"
      }
    `;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    let jsonText = response.text();

    // Sanitize response formatting if Gemini includes Markdown json blocks
    if (jsonText.includes('```')) {
      jsonText = jsonText.replace(/```json/g, '').replace(/```/g, '').trim();
    }

    const aiResult = JSON.parse(jsonText);
    
    // Ensure AI values are valid, else slide back to fallback
    if (!CATEGORIES.includes(aiResult.category)) {
      aiResult.category = fallback.category;
    }
    if (!['low', 'medium', 'high', 'critical'].includes(aiResult.priority)) {
      aiResult.priority = fallback.priority;
    }

    return {
      category: aiResult.category || fallback.category,
      priority: aiResult.priority || fallback.priority,
      summary: aiResult.summary || fallback.summary,
      recommendation: aiResult.recommendation || fallback.recommendation
    };
  } catch (error) {
    console.error('Gemini AI Analysis failed:', error.message);
    return fallback;
  }
};

/**
 * Duplicate Complaint Detector
 * Scans MongoDB for open complaints in the last 7 days at the same location and category.
 */
export const detectDuplicateComplaints = async (location, category, title, description, ComplaintModel) => {
  try {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    // Find active complaints at same location & category in recent days
    const matches = await ComplaintModel.find({
      category,
      location: { $regex: new RegExp(location.trim(), 'i') },
      status: { $in: ['submitted', 'pending_review', 'assigned', 'in_progress'] },
      createdDate: { $gte: sevenDaysAgo }
    }).populate('studentReference', 'fullName');

    if (matches.length === 0) {
      return [];
    }

    // Direct Jaccard or keyword similarity score
    const sanitizeAndTokenize = (str) => {
      return new Set(str.toLowerCase().replace(/[^a-z0-9 ]/g, '').split(' ').filter(w => w.length > 2));
    };

    const targetWords = sanitizeAndTokenize(`${title} ${description}`);
    const duplicateAlerts = [];

    for (const match of matches) {
      const matchWords = sanitizeAndTokenize(`${match.title} ${match.description}`);
      
      // Calculate intersection
      const intersection = [...targetWords].filter(w => matchWords.has(w));
      const union = new Set([...targetWords, ...matchWords]);
      
      const similarityScore = intersection.length / union.size;

      // If text similarity exceeds threshold (e.g. 25%), consider it a potential duplicate
      if (similarityScore > 0.25 || match.title.toLowerCase() === title.toLowerCase()) {
        duplicateAlerts.push({
          complaintId: match.complaintId,
          _id: match._id,
          title: match.title,
          studentName: match.studentReference?.fullName || 'Anonymous student',
          status: match.status,
          similarity: Math.round(similarityScore * 100)
        });
      }
    }

    return duplicateAlerts;
  } catch (err) {
    console.error('Duplicate detection failed:', err);
    return [];
  }
};
