import { animate, group, query, stagger, state, style, transition, trigger } from '@angular/animations';

export const scrollRevealAnimation = trigger('scrollReveal', [
  state('hidden, visible', style({})),
  transition('hidden => visible', [
    query(
      'h1, h2, h3, p, .section-eyebrow, .about-eyebrow, img, .hero__actions, .stat, .highlight__icon, .mission-card__mark, .key-figure, .activity-card__category, .project-tag, .partner-action, .partner-item, .newsletter__form, app-button, .home-action, .newsletter__contact, .mission-icon, .engagement-facts span, .engagement-card, .core-value, .governance-card, .board-card, .board-linkedin',
      [
        style({ opacity: 0, transform: 'translateY(18px)' }),
        stagger('65ms', [
          animate(
            '420ms cubic-bezier(0.2, 0.65, 0.3, 1)',
            style({ opacity: 1, transform: 'translateY(0)' })
          )
        ])
      ],
      { optional: true }
    )
  ])
]);

export const heroRevealAnimation = trigger('heroReveal', [
  transition(':enter', [
    query(
      'h1, p, .about-breadcrumb',
      [
        style({ opacity: 0, transform: 'translateY(18px)' }),
        stagger('65ms', [
          animate(
            '420ms cubic-bezier(0.2, 0.65, 0.3, 1)',
            style({ opacity: 1, transform: 'translateY(0)' })
          )
        ])
      ],
      { optional: true }
    )
  ])
]);

export const footerRevealAnimation = trigger('footerReveal', [
  state('hidden, visible', style({})),
  transition('hidden => visible', [
    query(
      'h2:not(.visually-hidden), p, a',
      [
        style({ opacity: 0, transform: 'translateY(18px)' }),
        stagger('65ms', [
          animate(
            '420ms cubic-bezier(0.2, 0.65, 0.3, 1)',
            style({ opacity: 1, transform: 'translateY(0)' })
          )
        ])
      ],
      { optional: true }
    )
  ])
]);

export const pageTransitionAnimation = trigger('pageTransition', [
  state('visible', style({ opacity: 1 })),
  transition(':enter', [
    query(':self', [
      group([
        animate('280ms ease-out', style({ opacity: 1 })),
        query(':scope > *', [
          stagger(40, animate('220ms ease-out', style({ opacity: 1 })))
        ], { optional: true })
      ])
    ], { optional: true })
  ])
]);
