import { AppState, CONSTANTS } from '../types';

const BASE_URL = `https://api.telegram.org/bot${CONSTANTS.TELEGRAM_TOKEN}`;

export const TelegramService = {
  /**
   * Fetches the latest state from Telegram using the PINNED MESSAGE mechanism.
   * This is more reliable than getUpdates because getUpdates ignores messages sent by the bot itself.
   */
  async fetchState(): Promise<AppState | null> {
    try {
      // Sử dụng getChat để lấy thông tin về Pinned Message
      const response = await fetch(`${BASE_URL}/getChat?chat_id=${CONSTANTS.TELEGRAM_CHAT_ID}`);
      const data = await response.json();

      if (!data.ok || !data.result || !data.result.pinned_message) {
        console.warn("Không tìm thấy tin nhắn được ghim (pinned message) chứa dữ liệu.");
        return null;
      }

      const pinnedMsg = data.result.pinned_message;

      // Trường hợp 1: Dữ liệu là Text JSON
      if (pinnedMsg.text) {
          try {
              const parsed = JSON.parse(pinnedMsg.text);
              if (parsed.classes && parsed.students) {
                  console.log("State loaded from Pinned Message ID:", pinnedMsg.message_id);
                  return parsed as AppState;
              }
          } catch (e) {
              console.error("Lỗi parse JSON từ pinned message:", e);
          }
      } 
      
      // Trường hợp 2: Dữ liệu là File (Document) do quá dài
      if (pinnedMsg.document) {
          console.log("Phát hiện dữ liệu dạng file, đang tải file...");
          // 1. Lấy đường dẫn file
          const fileRes = await fetch(`${BASE_URL}/getFile?file_id=${pinnedMsg.document.file_id}`);
          const fileData = await fileRes.json();
          
          if (fileData.ok && fileData.result.file_path) {
              // 2. Tải nội dung file
              const contentRes = await fetch(`https://api.telegram.org/file/bot${CONSTANTS.TELEGRAM_TOKEN}/${fileData.result.file_path}`);
              const jsonContent = await contentRes.json();
              return jsonContent as AppState;
          }
      }

      return null;
    } catch (error) {
      console.error("Failed to fetch state from Telegram:", error);
      throw error;
    }
  },

  /**
   * Saves the current state to Telegram by sending a new message AND PINNING IT.
   */
  async saveState(state: AppState): Promise<boolean> {
    try {
      const payload = JSON.stringify(state);
      let messageIdToPin: number | null = null;
      
      // 1. Gửi tin nhắn chứa dữ liệu
      if (payload.length > 4000) {
         // Nếu quá dài thì gửi dạng file
         const blob = new Blob([payload], { type: 'application/json' });
         const formData = new FormData();
         formData.append('chat_id', CONSTANTS.TELEGRAM_CHAT_ID);
         formData.append('document', blob, `backup_${Date.now()}.json`);
         formData.append('caption', 'Auto-save data update');

         const response = await fetch(`${BASE_URL}/sendDocument`, {
             method: 'POST',
             body: formData
         });
         const resData = await response.json();
         if (resData.ok) messageIdToPin = resData.result.message_id;
      } else {
          // Gửi dạng text
          const response = await fetch(`${BASE_URL}/sendMessage`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              chat_id: CONSTANTS.TELEGRAM_CHAT_ID,
              text: payload,
              disable_notification: true,
            }),
          });
          const resData = await response.json();
          if (resData.ok) messageIdToPin = resData.result.message_id;
      }

      // 2. Ghim tin nhắn vừa gửi (QUAN TRỌNG: Để lần sau load lại được)
      if (messageIdToPin) {
          await fetch(`${BASE_URL}/pinChatMessage`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                  chat_id: CONSTANTS.TELEGRAM_CHAT_ID,
                  message_id: messageIdToPin,
                  disable_notification: true
              })
          });
          return true;
      }
      
      return false;
    } catch (error) {
      console.error("Failed to save state to Telegram:", error);
      return false;
    }
  }
};