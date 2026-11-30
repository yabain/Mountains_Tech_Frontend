import { booleanAttribute, ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, forwardRef, HostListener, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AbstractControl, ControlValueAccessor, NG_VALIDATORS, NG_VALUE_ACCESSOR, ValidationErrors, Validator } from '@angular/forms';

@Component({
  selector: 'app-admin-date-time-picker',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="date-picker">
      <div class="date-picker__trigger-row">
        <input
          class="date-picker__trigger"
          type="text"
          [id]="inputId"
          [value]="displayValue"
          [placeholder]="mode === 'date' ? 'Choisir une date' : 'Choisir une date et une heure'"
          [disabled]="disabled"
          [required]="required"
          [attr.aria-expanded]="open"
          [attr.aria-controls]="panelId"
          readonly
          (click)="toggle()"
          (blur)="markTouched()"
        />
        <button
          class="date-picker__button"
          type="button"
          [disabled]="disabled"
          [attr.aria-label]="open ? 'Fermer le calendrier' : 'Ouvrir le calendrier'"
          [attr.aria-expanded]="open"
          [attr.aria-controls]="panelId"
          (click)="toggle()"
        >
          <i class="bi bi-calendar3" aria-hidden="true"></i>
        </button>
      </div>

      @if (open) {
        <div class="date-picker__panel" [id]="panelId">
          <label>
            Date
            <input type="date" [value]="pendingDate" [min]="minDate" [disabled]="disabled" (change)="setDate($any($event.target).value)" />
          </label>
          @if (mode === 'datetime') {
            <label>
              Heure
              <input type="time" [value]="pendingTime" [min]="minTime" [disabled]="disabled" (change)="setTime($any($event.target).value)" />
            </label>
          }
        </div>
      }
    </div>
  `,
  styleUrl: './admin-date-time-picker.component.scss',
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AdminDateTimePickerComponent), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => AdminDateTimePickerComponent), multi: true }
  ],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdminDateTimePickerComponent implements ControlValueAccessor, Validator {
  @Input() mode: 'date' | 'datetime' = 'datetime';
  @Input() inputId = '';
  @Input() panelId = '';
  @Input({ transform: booleanAttribute }) required = false;
  @Input() min = '';

  value = '';
  pendingDate = '';
  pendingTime = '';
  open = false;
  disabled = false;

  private dateSelected = false;
  private timeSelected = false;
  private onChange: (value: string) => void = () => undefined;
  private onTouched: () => void = () => undefined;
  private onValidatorChange: () => void = () => undefined;

  constructor(
    private readonly element: ElementRef<HTMLElement>,
    private readonly changeDetector: ChangeDetectorRef
  ) {}

  get displayValue(): string {
    if (!this.value) return '';
    const [date, time] = this.value.split('T');
    const parsedDate = new Date(`${date}T12:00:00`);
    if (Number.isNaN(parsedDate.getTime())) return this.value;
    const dateLabel = parsedDate.toLocaleDateString('fr-FR', { dateStyle: 'long' });
    return this.mode === 'datetime' && time
      ? `${dateLabel} à ${time.slice(0, 5)}`
      : dateLabel;
  }

  get minDate(): string {
    return this.min.slice(0, 10);
  }

  get minTime(): string {
    return this.pendingDate === this.minDate ? this.min.slice(11, 16) : '';
  }

  writeValue(value: unknown): void {
    this.value = typeof value === 'string' ? value : '';
    const [date = '', time = ''] = this.value.split('T');
    this.pendingDate = date;
    this.pendingTime = time.slice(0, 5);
    this.changeDetector.markForCheck();
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.disabled = disabled;
    this.changeDetector.markForCheck();
  }

  validate(control: AbstractControl): ValidationErrors | null {
    return this.required && !control.value ? { required: true } : null;
  }

  registerOnValidatorChange(fn: () => void): void {
    this.onValidatorChange = fn;
  }

  toggle(): void {
    if (this.disabled) return;
    this.open = !this.open;
    if (this.open) {
      const [date = '', time = ''] = this.value.split('T');
      this.pendingDate = date;
      this.pendingTime = time.slice(0, 5);
      this.dateSelected = false;
      this.timeSelected = false;
    }
  }

  setDate(date: string): void {
    this.pendingDate = date;
    if (this.mode === 'date') {
      this.commit(date);
      this.open = false;
      return;
    }
    this.dateSelected = !!date;
    this.commitDateTimeIfComplete();
  }

  setTime(time: string): void {
    this.pendingTime = time;
    this.timeSelected = !!time;
    this.commitDateTimeIfComplete();
  }

  markTouched(): void {
    this.onTouched();
  }

  @HostListener('document:click', ['$event'])
  closeWhenClickingOutside(event: MouseEvent): void {
    if (this.open && !this.element.nativeElement.contains(event.target as Node)) {
      this.open = false;
      this.markTouched();
    }
  }

  private commitDateTimeIfComplete(): void {
    if (this.pendingDate && this.pendingTime && this.dateSelected && this.timeSelected) {
      this.commit(`${this.pendingDate}T${this.pendingTime}`);
      this.open = false;
    }
  }

  private commit(value: string): void {
    this.value = value;
    this.onChange(value);
    this.onValidatorChange();
    this.markTouched();
    this.changeDetector.markForCheck();
  }
}
