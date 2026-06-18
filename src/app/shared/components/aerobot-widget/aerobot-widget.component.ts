import { CommonModule } from '@angular/common';
import { Component, ElementRef, OnDestroy, OnInit, ViewChild, inject } from '@angular/core';
import { delay } from 'rxjs';
import { AerobotService } from '../../../core/services/aerobot.service';
import { AerobotUiService } from '../../services/aerobot-ui.service';

type MessageRole = 'bot' | 'user';

interface ChatMessage {
  role: MessageRole;
  text: string;
  timestamp: Date;
}

@Component({
  selector: 'app-aerobot-widget',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './aerobot-widget.component.html',
  styles: [`
    @keyframes aerobot-wave {
      0% {
        transform: scale(0.82);
        opacity: 0.5;
      }
      65% {
        transform: scale(1.32);
        opacity: 0.08;
      }
      100% {
        transform: scale(1.45);
        opacity: 0;
      }
    }

    .aerobot-wave {
      animation: aerobot-wave 2.8s ease-out infinite;
    }

    .aerobot-wave-delay-1 {
      animation-delay: 0.9s;
    }

    .aerobot-wave-delay-2 {
      animation-delay: 1.8s;
    }
  `]
})
export class AerobotWidgetComponent implements OnInit, OnDestroy {
  private readonly aerobotService = inject(AerobotService);
  private readonly aerobotUiService = inject(AerobotUiService);

  @ViewChild('messagesContainer')
  private messagesContainer?: ElementRef<HTMLDivElement>;

  isOpen = false;
  isMinimized = false;
  isTyping = false;
  inputText = '';
  messages: ChatMessage[] = [];
  private uiSubscription = this.aerobotUiService.commands$.subscribe((command) => {
    this.open();
    if (command.prompt) {
      this.applyQuickPrompt(command.prompt);
    }
  });

  ngOnInit(): void {}

  ngOnDestroy(): void {
    this.uiSubscription.unsubscribe();
  }

  open(): void {
    this.isOpen = true;
    this.isMinimized = false;

    if (this.messages.length === 0) {
      this.messages.push({
        role: 'bot',
        text: 'Hola, soy AeroBot. Puedo ayudarte con tu proceso de certificacion. ¿Que necesitas hoy?',
        timestamp: new Date()
      });
    }

    this.scrollToBottom();
  }

  close(): void {
    this.isOpen = false;
    this.isMinimized = false;
    this.isTyping = false;
  }

  minimize(): void {
    this.isMinimized = !this.isMinimized;
  }

  applyQuickPrompt(prompt: string): void {
    this.inputText = prompt;
    this.sendMessage();
  }

  handleKeydown(event: Event): void {
    const keyboardEvent = event as KeyboardEvent;
    if (keyboardEvent.key === 'Enter' && !keyboardEvent.shiftKey) {
      keyboardEvent.preventDefault();
      this.sendMessage();
    }
  }

  sendMessage(): void {
    const text = this.inputText.trim();
    if (!text || this.isTyping) {
      return;
    }

    this.messages.push({
      role: 'user',
      text,
      timestamp: new Date()
    });
    this.inputText = '';
    this.isTyping = true;
    this.scrollToBottom();

    const mockDelay = 700 + Math.floor(Math.random() * 500);
    this.aerobotService
      .sendMessage(text)
      .pipe(delay(mockDelay))
      .subscribe((response) => {
        this.messages.push({
          role: 'bot',
          text: response.reply,
          timestamp: new Date()
        });
        this.isTyping = false;
        this.scrollToBottom();
      });
  }

  private scrollToBottom(): void {
    setTimeout(() => {
      const container = this.messagesContainer?.nativeElement;
      if (!container) {
        return;
      }
      container.scrollTop = container.scrollHeight;
    });
  }
}
