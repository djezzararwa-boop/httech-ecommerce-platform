
import { Injectable } from '@angular/core';
import { CanActivate, Router, UrlTree } from '@angular/router';

@Injectable({
    providedIn : 'root'
})
export class AdminGuard implements CanActivate{

    constructor(private router : Router){}
  canActivate(): boolean | UrlTree {

        const roles = JSON.parse(localStorage.getItem('roles') || '[]');
        if (roles.includes('ROLE_ADMIN')) {
            return true;
        }
        return this.router.parseUrl('/login');
    }
}
