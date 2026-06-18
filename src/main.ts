import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';

bootstrapApplication(AppComponent, appConfig)
  .then(() => {
    if (typeof document !== 'undefined') {
      document.body.classList.add('app-ready');
    }
  })
  .catch((err) => {
    console.error(err);
    if (typeof document !== 'undefined') {
      document.body.classList.add('app-ready');
    }
  });
