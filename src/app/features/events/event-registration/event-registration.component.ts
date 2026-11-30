import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { ApiService } from '../../../core/http/api.service';
import { adminDynamicRoutes } from '../../../core/constants/api-routes';
import { NotificationService } from '../../../core/services/notification.service';
import { resolveMediaUrl } from '../../../core/utils/media-url';

interface EventData {
  id: string;
  slug: string;
  title: string;
  startAt: string;
  endAt?: string;
  location?: string;
  coverUrl?: string;
  registrationRequired: boolean;
  capacity?: number;
}

/**
 * Formulaire d'inscription à un événement en 3 étapes : infos personnelles, confirmation, reçu.
 * Récupère l'événement via son slug, vérifie qu'il nécessite une inscription,
 * puis soumet les données à l'API. Redirige si l'événement est introuvable ou sans inscription.
 */
@Component({
  selector: 'app-event-registration',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './event-registration.component.html',
})
export class EventRegistrationComponent implements OnInit {
  eventSlug = '';
  event: EventData | null = null;
  loadingEvent = true;
  eventLoadError = '';
  submitting = false;

  mediaUrl(value?: string): string {
    return resolveMediaUrl(value);
  }

  currentStep = 1;
  steps = [
    { id: 1, label: 'Mes infos' },
    { id: 2, label: 'Confirmation' },
    { id: 3, label: 'Reçu' }
  ];

  // Step 1
  firstName = '';
  lastName = '';
  email = '';
  phone = '';
  organization = '';

  // Step 2
  consent = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private api: ApiService,
    private notification: NotificationService,
    private changeDetectorRef: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.eventSlug = this.route.snapshot.paramMap.get('slug') || '';
    if (!this.eventSlug) {
      this.notification.error('Événement introuvable');
      this.router.navigate(['/evenements']);
      return;
    }
    this.loadEvent();
  }

  loadEvent(): void {
    this.api.get<{success: boolean, data: EventData}>(adminDynamicRoutes.publicEventSlug(this.eventSlug))
      .pipe(finalize(() => {
        this.loadingEvent = false;
        this.changeDetectorRef.markForCheck();
      }))
      .subscribe({
        next: (res) => {
          this.event = res.data;
          if (!this.event?.registrationRequired) {
            this.notification.error("Cet événement ne nécessite pas d'inscription");
            this.router.navigate(['/evenements', this.eventSlug]);
          }
          this.changeDetectorRef.markForCheck();
        },
        error: () => {
          this.eventLoadError = 'Cet événement est introuvable ou ne peut pas être chargé pour le moment.';
          this.notification.error('Impossible de charger l\'événement');
        }
      });
  }

  nextStep(): void {
    if (this.currentStep === 1 && !this.validateStep1()) return;
    if (this.currentStep === 2 && !this.consent) {
      this.notification.error('Le consentement est obligatoire');
      return;
    }
    if (this.currentStep < this.steps.length) this.currentStep++;
  }

  prevStep(): void {
    if (this.currentStep > 1) this.currentStep--;
  }

  private validateStep1(): boolean {
    if (!this.firstName || !this.lastName || !this.email) {
      this.notification.error('Prénom, nom et email sont obligatoires');
      return false;
    }
    return true;
  }

  submit(): void {
    if (this.submitting) return;
    if (!this.consent) {
      this.notification.error('Le consentement est obligatoire');
      return;
    }

    this.submitting = true;
    const payload = {
      firstName: this.firstName,
      lastName: this.lastName,
      email: this.email,
      phone: this.phone || null,
      organization: this.organization || null,
      consent: this.consent
    };

    this.api.post<{success: boolean, data: {registrationId: string, status: string}}>(
      adminDynamicRoutes.publicEventRegistrations(this.event?.id || this.eventSlug),
      payload
    ).subscribe({
      next: (res) => {
        this.submitting = false;
        this.notification.success('Inscription confirmée !');
        this.currentStep = 3;
      },
      error: (err) => {
        this.submitting = false;
        const msg = err?.error?.message || 'Erreur lors de l\'inscription';
        this.notification.error(msg);
      }
    });
  }

  goToEvent(): void {
    this.router.navigate(['/evenements', this.eventSlug]);
  }

  goToEvents(): void {
    this.router.navigate(['/evenements']);
  }

  formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }

  formatTime(dateStr: string): string {
    return new Date(dateStr).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  }
}