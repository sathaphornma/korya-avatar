import type { AvatarState, CharacterProfile, ChatMessage } from '../types/avatar';

export interface LLMReply {
  text: string;
  emotion: AvatarState;
  source: 'gemini' | 'demo';
}

function cleanSpeechText(raw: string): string {
  return raw
    .replace(/[*_`#>-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function inferEmotion(userText: string, replyText: string): AvatarState {
  const combined = `${userText} ${replyText}`.toLowerCase();
  if (
    /(ดีใจ|เย้|ฉลอง|สุดยอด|เยี่ยม|ขอบคุณ|น่ารัก|ฮ่า|happy|celebrate|awesome|great|yay|smile|wink|ชูสองนิ้ว)/.test(
      combined
    )
  ) {
    return 'happy';
  }
  return 'speaking';
}

function generateSmartDemoReply(userText: string, character: CharacterProfile): LLMReply {
  const q = userText.toLowerCase();

  if (character.id === 'korya') {
    if (/(แนะนำตัว|ชื่ออะไร|เป็นใคร|who are you|hello|สวัสดี)/.test(q)) {
      return {
        text: 'สวัสดีค่ะ! กอหญ้าเป็น AI Partner จาก FAM-NEX ค่ะ พร้อมช่วยดูแลและวิเคราะห์ข้อมูลตั้งแต่ฟาร์ม โรงฟัก โรงอาหารสัตว์ ไปจนถึงโรงงานแปรรูปเลยนะคะ มีอะไรให้กอหญ้าช่วยบอกได้ตลอดเลยค่ะ',
        emotion: 'happy',
        source: 'demo',
      };
    }
    if (/(ดีใจ|ยิ้ม|น่ารัก|เยี่ยม|ฉลอง|ชูสองนิ้ว|happy|wink)/.test(q)) {
      return {
        text: 'เย้! ขอบคุณมากเลยนะคะ กอหญ้าดีใจมากๆ ที่ได้อยู่เป็นคู่คิดช่วยงานคุณในวันนี้ พร้อมลุยไปด้วยกันนะคะ!',
        emotion: 'happy',
        source: 'demo',
      };
    }
    if (/(ฟาร์ม|โรงฟัก|สรุป|สถานการณ์|ข้อมูล|farm|hatchery|chain)/.test(q)) {
      return {
        text: 'ภาพรวมระบบวันนี้ราบรื่นดีมากเลยค่ะ อุณหภูมิและความชื้นในโรงเรือนอยู่ในเกณฑ์มาตรฐาน อัตราการฟักตัวขยับดีขึ้นสองเปอร์เซ็นต์ และยังไม่มีจุดแจ้งเตือนผิดปกติค่ะ อยากให้กอหญ้าเจาะลึกจุดไหนเพิ่มเติมไหมคะ?',
        emotion: 'speaking',
        source: 'demo',
      };
    }
    if (/(ประสิทธิภาพ|วิเคราะห์|แนะนำ|ปรับปรุง|ผลิต|improve)/.test(q)) {
      return {
        text: 'กอหญ้าแนะนำให้เชื่อมต่อข้อมูลอัตราการแลกเนื้อเข้ากับค่าสภาพอากาศแบบเรียลไทม์ค่ะ จะช่วยให้ปรับสูตรอาหารและระบบระบายอากาศได้แม่นยำขึ้น ลดต้นทุนได้ทันทีเลยค่ะ',
        emotion: 'speaking',
        source: 'demo',
      };
    }
    if (/(วิดีโอ|โปร่งแสง|webm|avatar|gemini|api)/.test(q)) {
      return {
        text: 'ตอนนี้กอหญ้าเคลื่อนไหวด้วยวิดีโอ WebM พื้นหลังโปร่งแสงที่สลับท่าทางตามอารมณ์อัตโนมัติค่ะ คุณสามารถใส่ Gemini API Key ในเมนูตั้งค่า เพื่อให้กอหญ้าคิดและตอบโต้ด้วยสมอง Gemini จริงๆ ได้ทันทีเลยนะคะ',
        emotion: 'speaking',
        source: 'demo',
      };
    }
    return {
      text: `รับทราบเรื่อง "${userText}" แล้วค่ะ กอหญ้าพร้อมช่วยคิดและหาคำตอบให้อย่างเต็มที่เลยนะคะ หากต้องการให้เชื่อมต่อกับ Gemini API แบบเต็มรูปแบบ สามารถกดไอคอนตั้งค่ามุมขวาบนเพื่อใส่ API Key ได้เลยค่ะ`,
      emotion: inferEmotion(userText, ''),
      source: 'demo',
    };
  }

  if (character.id === 'phupha') {
    if (/(วิดีโอ|โปร่งแสง|webm|avatar|ทำงานยังไง)/.test(q)) {
      return {
        text: 'ระบบนี้ใช้คลิปวิดีโอ VP9 WebM ที่มีช่อง Alpha โปร่งแสงแยกตามสถานะ ทั้งตอนพัก ฟัง คิด พูด และดีใจครับ เราซ้อนเลเยอร์วิดีโอสองชั้นเพื่อสลับท่าทางแบบ Crossfade เนียนตาไร้รอยต่อ และรองรับอัปโหลดคลิปใหม่ของคุณเองใน Studio ด้วยครับ',
        emotion: 'speaking',
        source: 'demo',
      };
    }
    if (/(iot|เซนเซอร์|ฟาร์ม|sensor)/.test(q)) {
      return {
        text: 'สำหรับฟาร์มอัจฉริยะ ผมแนะนำเซนเซอร์วัดอุณหภูมิ ความชื้น แอมโมเนีย และปริมาณน้ำแบบ LoRaWAN ส่งข้อมูลเข้าแดชบอร์ดกลางแบบเรียลไทม์ เพื่อให้ AI แจ้งเตือนความผิดปกติก่อนเกิดความเสียหายครับ',
        emotion: 'speaking',
        source: 'demo',
      };
    }
    if (/(gemini|api|เรียลไทม์|เชื่อมต่อ)/.test(q)) {
      return {
        text: 'เราสามารถเชื่อมต่อ Gemini API ได้ทันทีผ่านหน้าตั้งค่าครับ ระบบจะขอคำตอบเป็นโครงสร้างพร้อมแท็กอารมณ์ เพื่อสั่งสลับคลิปแอนิเมชันและอ่านออกเสียงภาษาไทยได้โดยอัตโนมัติครับ',
        emotion: 'speaking',
        source: 'demo',
      };
    }
    if (/(เยี่ยม|สุดยอด|ขอบคุณ|ดีใจ|great|awesome)/.test(q)) {
      return {
        text: 'ขอบคุณมากครับ! ยินดีที่ได้ร่วมออกแบบและพัฒนาระบบไปด้วยกัน มีโจทย์เทคนิคตรงไหนบอกผมได้เสมอครับ',
        emotion: 'happy',
        source: 'demo',
      };
    }
    return {
      text: `เข้าใจประเด็นเรื่อง "${userText}" ครับ จากมุมมองสถาปัตยกรรมระบบ เราสามารถแตกโจทย์นี้ออกเป็นขั้นตอนที่วัดผลได้ชัดเจน หากใส่ Gemini API Key ในเมนูตั้งค่า ผมจะช่วยวิเคราะห์ข้อมูลจริงแบบละเอียดให้ทันทีครับ`,
      emotion: inferEmotion(userText, ''),
      source: 'demo',
    };
  }

  // Puifai
  if (/(กำลังใจ|เหนื่อย|สู้|ท้อ)/.test(q)) {
    return {
      text: 'จิ๊บๆ! ส่งพลังใจให้เต็มร้อยเลยฮับ วันนี้คุณเก่งมากแล้วนะ พักหายใจลึกๆ แล้วค่อยๆ ลุยต่อ ปุยฝ้ายกับพี่กอหญ้าคอยเชียร์อยู่ข้างๆ ตลอดเลยฮับ!',
      emotion: 'happy',
      source: 'demo',
    };
  }
  if (/(ฉลอง|เย้|ดีใจ|น่ารัก|สุดยอด)/.test(q)) {
    return {
      text: 'เย้ๆ จิ๊บๆ! ปุยฝ้ายดีใจจนปีกกระพือเลยฮับ มาฉลองความสำเร็จด้วยกันนะ!',
      emotion: 'happy',
      source: 'demo',
    };
  }
  if (/(ทำอะไรได้|แนะนำตัว|เป็นใคร)/.test(q)) {
    return {
      text: 'ปุยฝ้ายเป็นลูกเจี๊ยบ AI คู่หูของพี่กอหญ้าฮับ คอยคุยเล่น ให้กำลังใจ และช่วยย่อยข้อมูลยากๆ ให้ฟังง่ายสนุกขึ้น กดคุยด้วยเสียงกับปุยฝ้ายได้เลยนะฮับ!',
      emotion: 'happy',
      source: 'demo',
    };
  }
  return {
    text: `จิ๊บๆ! ปุยฝ้ายได้ยินเรื่อง "${userText}" แล้วฮับ น่าสนใจมากเลย ถ้าใส่ Gemini API Key ในปุ่มตั้งค่าด้านบน ปุยฝ้ายจะคุยโต้ตอบได้ฉลาดรอบรู้ขึ้นอีกสิบเท่าเลยนะฮับ!`,
    emotion: inferEmotion(userText, ''),
    source: 'demo',
  };
}

export async function askAvatarLLM(params: {
  userText: string;
  character: CharacterProfile;
  history: ChatMessage[];
  apiKey: string;
  model: string;
}): Promise<LLMReply> {
  const { userText, character, history, apiKey, model } = params;
  const trimmedKey = apiKey.trim();

  if (!trimmedKey) {
    // Realistic brief thinking pause in Demo Mode so user sees the thinking animation
    await new Promise((r) => setTimeout(r, 750));
    return generateSmartDemoReply(userText, character);
  }

  const recent = history
    .filter((m) => m.characterId === character.id)
    .slice(-8)
    .map((m) => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: m.text }],
    }));

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model || 'gemini-2.5-flash'
  )}:generateContent?key=${encodeURIComponent(trimmedKey)}`;

  const systemInstruction = `${character.systemPrompt}

ตอบกลับเป็น JSON object เท่านั้นในรูปแบบนี้:
{"reply": "ข้อความตอบกลับภาษาเดียวกับผู้ใช้ที่เหมาะสำหรับอ่านออกเสียง", "emotion": "speaking" หรือ "happy"}
เลือก "happy" เมื่อคำตอบมีความยินดี ชื่นชม ทักทายอย่างอบอุ่น หรือฉลอง และเลือก "speaking" สำหรับการอธิบายหรือพูดคุยทั่วไป`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: systemInstruction }] },
      contents: [...recent, { role: 'user', parts: [{ text: userText }] }],
      generationConfig: {
        temperature: 0.75,
        maxOutputTokens: 320,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    let errDetail = `HTTP ${response.status}`;
    try {
      const errJson = await response.json();
      errDetail = errJson?.error?.message || errDetail;
    } catch {
      // ignore json error
    }
    throw new Error(`Gemini API: ${errDetail}`);
  }

  const data = await response.json();
  const rawText: string =
    data?.candidates?.[0]?.content?.parts
      ?.map((p: { text?: string }) => p.text ?? '')
      .join('')
      .trim() || '';

  if (!rawText) {
    throw new Error('ไม่ได้รับข้อความตอบกลับจาก Gemini API');
  }

  try {
    const parsed = JSON.parse(rawText) as { reply?: string; emotion?: string };
    const reply = cleanSpeechText(parsed.reply || rawText);
    const emotion: AvatarState = parsed.emotion === 'happy' ? 'happy' : 'speaking';
    return { text: reply, emotion, source: 'gemini' };
  } catch {
    const reply = cleanSpeechText(rawText);
    return {
      text: reply,
      emotion: inferEmotion(userText, reply),
      source: 'gemini',
    };
  }
}
