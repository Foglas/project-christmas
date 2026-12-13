import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';

// No router: the root component switches scenes from the game state.
export const appConfig: ApplicationConfig = {
  providers: [provideBrowserGlobalErrorListeners()],
};
