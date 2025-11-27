import axios, { AxiosError } from "axios";

export interface ChatMessage {
  role: string;
  content: string;
}

export async function continueWritingServer(messages: ChatMessage[]) {
  try {
    console.log(" Sending to backend:", messages);

    const resp = await axios.post("/api/chat", { messages });

    console.log("Backend response:", resp.data);

    return resp.data.text as string;
  } catch (err) {
    const error = err as AxiosError;
    console.error("AXIOS ERROR:", error.response?.data || error.message);
    throw error;
  }
}
