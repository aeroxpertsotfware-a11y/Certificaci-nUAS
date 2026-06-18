import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

export interface AerobotUiCommand {
  prompt?: string;
  openOnly?: boolean;
}

@Injectable({ providedIn: 'root' })
export class AerobotUiService {
  private readonly commandSubject = new Subject<AerobotUiCommand>();
  readonly commands$ = this.commandSubject.asObservable();

  open(): void {
    this.commandSubject.next({ openOnly: true });
  }

  openWithPrompt(prompt: string): void {
    this.commandSubject.next({ prompt });
  }
}
