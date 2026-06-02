import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

// Define port of development server
const PORT = 3000;

async function startServer() {
  const app = express();
  
  // Middleware to parse incoming JSON
  app.use(express.json({ limit: "10mb" }));

  // API Check Status Endpoint
  app.get("/api/status", (req, res) => {
    const hasApiKey = !!process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== "MY_GEMINI_API_KEY";
    res.json({
      status: "online",
      hasApiKey,
      timestamp: new Date().toISOString()
    });
  });

  // Main Chat API Route with Gemini v3.5 Flash integration
  app.post("/api/chat", async (req, res) => {
    const { messages, personaId, systemInstruction } = req.body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "Tham số 'messages' không hợp lệ." });
    }

    const lastMessage = messages[messages.length - 1];
    const userPrompt = lastMessage.text;

    // Check if Gemini API key exists and is configured
    const apiKey = process.env.GEMINI_API_KEY;
    const isMockMode = !apiKey || apiKey === "" || apiKey === "MY_GEMINI_API_KEY" || apiKey.includes("YOUR_");

    if (isMockMode) {
      // Simulate real-time delay (e.g. 1-1.5 seconds) and return smart custom response
      setTimeout(() => {
        let responseText = "";
        const lowerPrompt = userPrompt.toLowerCase();

        // Custom responsive simulation rules based on Persona
        if (personaId === "coder") {
          if (lowerPrompt.includes("code") || lowerPrompt.includes("lập trình") || lowerPrompt.includes("html") || lowerPrompt.includes("css") || lowerPrompt.includes("react")) {
            responseText = `Chào bạn! Tôi đã phân tích câu hỏi về lập trình của bạn. Đây là một giải pháp mẫu tối ưu bằng React và Tailwind CSS:\n\n\`\`\`tsx\n// Component ví dụ\nimport React from 'react';\n\nexport const MyComponent = () => {\n  return (\n    <div className="p-6 max-w-sm mx-auto bg-white rounded-xl shadow-lg flex items-center space-x-4">\n      <div className="text-xl font-medium text-black">React & Tailwind</div>\n    </div>\n  );\n};\n\`\`\`\n\nBạn có muốn tôi chỉnh sửa hoặc giải thích chi tiết hơn về các thuộc tính CSS được sử dụng hoặc cấu trúc thư mục không?`;
          } else {
            responseText = `Tôi là Trợ lý Lập trình (Tech Assistant). Tôi có thể giúp bạn giải quyết các lỗi lập trình (React, Node.js, Python), phân tích thuật toán hoặc hướng dẫn tạo API. \n\nBạn có thể cung cấp thêm đoạn code bị lỗi hoặc mô tả chi tiết bài toán bạn đang giải quyết được không?`;
          }
        } else if (personaId === "creative") {
          if (lowerPrompt.includes("ý tưởng") || lowerPrompt.includes("sáng tạo") || lowerPrompt.includes("viết") || lowerPrompt.includes("marketing")) {
            responseText = `Ý tưởng của bạn rất tuyệt! Dưới đây là 3 góc độ khai thác sáng tạo mà bạn có thể áp dụng ngay:\n\n1. **Góc tiếp cận đột phá (Storytelling)**: Kể một câu chuyện mà đối tượng mục tiêu đồng cảm sâu sắc.\n2. **Góc tiếp cận trực quan (Visual-first)**: Sử dụng cấu trúc hình ảnh dạng thẻ (Bento Grid) kết hợp gam màu ấm dịu nhằm giữ chân người đọc.\n3. **Kêu gọi hành động tự nhiên**: Tránh thúc ép mua hàng, thay vào đó hãy tặng một giá trị miễn phí có ý nghĩa thực tế.\n\nBạn muốn tập trung phân tích sâu vào hướng đi nào trong 3 hướng này?`;
          } else {
            responseText = `Xin chào! Tôi có thể giúp bạn gieo mầm các ý tưởng nội dung độc lạ, lập dàn ý cho bài blog sáng tạo, đặt tên thương hiệu hay thiết kế kịch bản video thu hút. Hãy mô tả ý tưởng ban đầu của bạn nhé!`;
          }
        } else if (personaId === "zen") {
          responseText = `Hãy hít thở thật sâu... 🍃\n\nCuộc sống hiện đại luôn bận rộn và nhiều áp lực. Để tìm lại sự cân bằng, bạn có thể thực hành phương pháp thư giãn 5 phút sau:\n\n* **Bước 1**: Nhắm nhẹ mắt, hạ lỏng đôi vai.\n* **Bước 2**: Hít vào bằng mũi trong 4 giây, cảm nhận lồng ngực mở rộng.\n* **Bước 3**: Giữ hơi thở trong 4 giây.\n* **Bước 4**: Thở ra chậm rãi bằng miệng trong 6 giây.\n\nBạn có đang gặp căng thẳng về công việc hay khó ngủ không? Hãy chia sẻ với tôi để cùng tìm ra những thói quen sống an lành nhé.`;
        } else {
          // Standard Universal AI Assistant
          if (lowerPrompt.includes("xin chào") || lowerPrompt.includes("hello") || lowerPrompt.includes("hi")) {
            responseText = `Xin chào bạn! Rất vui được trò chuyện với bạn hôm nay. Tôi là một Trợ lý AI Đa Năng thông minh. \n\nTôi có thể giúp bạn dịch thuật, tóm tắt văn bản, trả lời các kiến thức tổng hợp hoặc thảo luận kế hoạch mới. Bạn đang cần hỗ trợ việc gì thế?`;
          } else if (lowerPrompt.includes("thời tiết") || lowerPrompt.includes("weather")) {
            responseText = `Thời tiết hôm nay có vẻ khá dễ chịu với gió nhẹ. Đây là thời cơ tuyệt vời để bạn ra ngoài đi dạo hoặc làm việc tại quán cà phê mộc mạc đấy! ☕️`;
          } else if (lowerPrompt.includes("tính năng") || lowerPrompt.includes("chức năng") || lowerPrompt.includes("làm được gì")) {
            responseText = `Đây là một hệ thống Chatbox chuyên nghiệp gồm nhiều tính năng hấp dẫn:\n\n* **Giao diện Glassmorphism**: Nền kính mờ hiện đại kết hợp hiệu ứng mềm mại.\n* **Thay đổi Persona**: Dễ dàng đổi trợ lý phù hợp với chủ đề trao đổi.\n* **Phân biệt gửi/nhận rõ ràng**: Tin nhắn trôi chảy, hiển thị đẹp mắt.\n* **Chia sẻ & Lưu trữ**: Hỗ trợ xuất file lịch sử chat nhanh chóng.\n\nHãy thử hỏi tôi bất cứ điều gì nhé!`;
          } else {
            responseText = `Cảm ơn câu hỏi của bạn về: "${userPrompt}". Với vai trò là Trợ lý AI, tôi phân tích được rằng đây là một chủ đề thú vị và cần nhiều góc nhìn.\n\nĐể giải quyết vấn đề này hiệu quả nhất, bạn nên chia nhỏ nó thành các nhiệm vụ nhỏ hơn hoặc thiết lập một sơ đồ tư duy rõ ràng. Hãy chia sẻ thêm nếu bạn muốn tôi đào sâu chi tiết!`;
          }
        }

        res.json({
          text: responseText,
          mock: true,
          model: "gemini-3.5-flash (Simulated)"
        });
      }, 1000);

    } else {
      // Real Gemini API Execution
      try {
        const ai = new GoogleGenAI({
          apiKey: apiKey,
          httpOptions: {
            headers: {
              "User-Agent": "aistudio-build",
            }
          }
        });

        // Map prior server messages into GoogleGenAI compliant chat history
        // GoogleGenAI chat logic expects prior messages in the format: { role: 'user' | 'model', parts: [{ text: '...' }] }
        // Exclude the last message from history as that is the active message sent via sendMessage
        const history = messages.slice(0, messages.length - 1).map((msg: any) => {
          return {
            role: msg.sender === "user" ? "user" : "model",
            parts: [{ text: msg.text }]
          };
        });

        // Initialize Chat Session with systemInstruction
        const chat = ai.chats.create({
          model: "gemini-3.5-flash",
          history: history,
          config: {
            systemInstruction: systemInstruction || "Bạn là một Trợ lý AI thông minh, đắc lực và giao tiếp lịch sự, tinh tế bằng tiếng Việt.",
            temperature: 0.85,
          }
        });

        // Generate response using sendMessage
        const chatResponse = await chat.sendMessage({
          message: userPrompt
        });

        const textOutput = chatResponse.text || "Xin lỗi, tôi gặp sự cố và không thể sinh câu trả lời lúc này.";

        res.json({
          text: textOutput,
          mock: false,
          model: "gemini-3.5-flash"
        });

      } catch (error: any) {
        console.error("Gemini API Error in backend:", error);
        res.status(500).json({
          error: "Sự cố khi kết nối với mô hình Gemini AI.",
          details: error.message || String(error)
        });
      }
    }
  });

  // Setup Vite Dev server middleware or static folder inside Cloud Run
  if (process.env.NODE_ENV !== "production") {
    console.log("Configuring Vite Development Middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  // Bound to port 3000 and interface 0.0.0.0
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start custom server:", err);
});
