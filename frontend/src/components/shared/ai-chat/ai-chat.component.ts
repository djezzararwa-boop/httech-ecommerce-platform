import { Component, ElementRef, ViewChild, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AiChatService } from '../../../services/aiChat.service';
import { AuthService } from '../../../services/auth.service';
import { Subscription, interval } from 'rxjs';

@Component({
  selector: 'app-ai-chat',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './ai-chat.component.html',
  styleUrls: ['./ai-chat.component.css']
})
export class AiChatComponent implements OnInit, OnDestroy {
  @ViewChild('scrollContainer') private scrollContainer!: ElementRef;

  isOpen = false;
  userMessage = '';
  loading = false;

  messages: { sender: string; text: string }[] = [];

  private lastAuthState: boolean = false;
  private checkAuthSub?: Subscription;

  constructor(
    private aiChatService: AiChatService,
    private authService: AuthService
  ) {}

  ngOnInit() {
    this.lastAuthState = this.authService.isAuthenticated();
    this.loadChatHistory();

    this.checkAuthSub = interval(1000).subscribe(() => {
      const currentState = this.authService.isAuthenticated();
      if (currentState !== this.lastAuthState) {
        this.lastAuthState = currentState;
        this.resetChatForNewSession();
      }
    });
  }

  ngOnDestroy() {
    if (this.checkAuthSub) {
      this.checkAuthSub.unsubscribe();
    }
  }

  private getStorageKey(): string {
    const token = this.authService.getToken();
    return token ? `chat_session_user_${token}` : 'chat_session_guest';
  }

  loadChatHistory() {
    const saved = localStorage.getItem(this.getStorageKey());
    if (saved) {
      try {
        this.messages = JSON.parse(saved);
        setTimeout(() => this.scrollToBottom(), 100);
      } catch (e) {
        this.initDefaultMessage();
      }
    } else {
      this.initDefaultMessage();
    }
  }

  initDefaultMessage() {
    this.messages = [
      { sender: 'ai', text: 'Bonjour ! 👋 Je suis votre assistant intelligent. Comment puis-je vous aider aujourd\'hui sur notre site ?' }
    ];
    this.saveChatHistory();
    setTimeout(() => this.scrollToBottom(), 100);
  }

  saveChatHistory() {
    localStorage.setItem(this.getStorageKey(), JSON.stringify(this.messages));
  }

  resetChatForNewSession() {
    localStorage.removeItem(this.getStorageKey());
    this.initDefaultMessage();
  }

  toggleChat() {
    this.isOpen = !this.isOpen;
    if (this.isOpen) {
      setTimeout(() => this.scrollToBottom(), 100);
    }
  }

  scrollToBottom(): void {
    try {
      if (this.scrollContainer) {
        this.scrollContainer.nativeElement.scrollTop = this.scrollContainer.nativeElement.scrollHeight;
      }
    } catch(err) { }
  }

  sendMessage() {
    if (!this.userMessage.trim() || this.loading) return;

    const text = this.userMessage;
    this.messages.push({ sender: 'user', text });
    this.userMessage = '';
    this.loading = true;
    this.saveChatHistory();

    // Descendre pour voir le message de l'utilisateur
    setTimeout(() => this.scrollToBottom(), 50);

    this.aiChatService.sendMessage(text).subscribe({
      next: (res) => {
        this.messages.push({ sender: 'ai', text: res.response });
        this.loading = false;
        this.saveChatHistory();
        // Descendre pour voir la réponse de l'IA
        setTimeout(() => this.scrollToBottom(), 50);
      },
      error: () => {
        this.messages.push({ sender: 'ai', text: "Oups ! Une erreur de connexion est survenue. Veuillez réessayer." });
        this.loading = false;
        this.saveChatHistory();
        setTimeout(() => this.scrollToBottom(), 50);
      }
    });
  }
}
