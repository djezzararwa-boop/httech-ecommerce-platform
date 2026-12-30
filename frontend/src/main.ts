// here we should mention all the global services and interceptors when starting the application

import { bootstrapApplication } from '@angular/platform-browser';
import { AppComponent } from './app/app.component';
import { routes } from './app/app.routes';

import {JwtInterceptor} from './interceptors/jwt.interceptor';
import { HTTP_INTERCEPTORS } from '@angular/common/http';


import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter } from '@angular/router';

bootstrapApplication(AppComponent, {

  providers : [
    provideRouter(routes),

    provideHttpClient(withInterceptors([JwtInterceptor])),

  ]
});


