import { Component, input } from '@angular/core';

@Component({selector:'app-hero-card',templateUrl:'./hero-card.component.html',styleUrl:'./hero-card.component.scss'})
export class HeroCardComponent { readonly variant=input.required<'dj'|'dev'>(); readonly title=input.required<string>(); readonly subtitle=input.required<string>(); readonly link=input.required<string>(); readonly target=input.required<string>(); }
