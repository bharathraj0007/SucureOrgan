import { Button } from '@/components/ui/button';
import { MessageCircle } from 'lucide-react';

const CHATBOT_URL = 'https://donor-angel-bot.lovable.app';

export function ChatbotWidget() {
  const handleOpenChatbot = () => {
    window.open(CHATBOT_URL, '_blank', 'noopener,noreferrer');
  };

  return (
    <Button
      onClick={handleOpenChatbot}
      className="fixed bottom-6 right-6 z-50 h-14 w-14 rounded-full shadow-lg bg-primary hover:bg-primary/90 transition-all hover:scale-105"
      size="icon"
      aria-label="Open chat assistant"
    >
      <MessageCircle className="h-6 w-6" />
    </Button>
  );
}
