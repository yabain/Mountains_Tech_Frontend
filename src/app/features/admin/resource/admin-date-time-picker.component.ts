import { booleanAttribute, ChangeDetectionStrategy, ChangeDetectorRef, Component, forwardRef, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AbstractControl, ControlValueAccessor, FormsModule, NG_VALIDATORS, NG_VALUE_ACCESSOR, ValidationErrors, Validator } from '@angular/forms';
import { DatePickerModule } from 'primeng/datepicker';

@Component({
  selector: 'app-admin-date-time-picker',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePickerModule],
  template: `
    <p-datepicker
      styleClass="date-picker__control"
      inputStyleClass="date-picker__input"
      panelStyleClass="date-picker__panel"
      [inputId]="inputId"
      [name]="name"
      [placeholder]="mode === 'date' ? 'Choisir une date' : 'Choisir une date et une heure'"
      [ariaLabel]="mode === 'date' ? 'Choisir une date' : 'Choisir une date et une heure'"
      [ngModel]="selectedDate"
      [ngModelOptions]="{ standalone: true }"
      (ngModelChange)="onDateChange($event)"
      (onBlur)="markTouched()"
      [disabled]="disabled"
      [required]="required"
      [minDate]="minDate"
      [dateFormat]="'dd/mm/yy'"
      [showTime]="mode === 'datetime'"
      [hourFormat]="'24'"
      [showIcon]="true"
      [iconDisplay]="'input'"
      [icon]="'bi bi-calendar3'"
      [showButtonBar]="true"
      [readonlyInput]="true"
      [appendTo]="'body'"
      [touchUI]="false"
    />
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
  @Input() name = '';
  @Input({ transform: booleanAttribute }) required = false;
  @Input() min = '';

  value = '';
  selectedDate: Date | null = null;
  disabled = false;

  private onChange: (value: string) => void = () => undefined;
  private onTouched: () => void = () => undefined;
  private onValidatorChange: () => void = () => undefined;

  constructor(private readonly changeDetector: ChangeDetectorRef) {}

  get minDate(): Date | null {
    return this.parseDate(this.min);
  }

  writeValue(value: unknown): void {
    this.value = typeof value === 'string' ? value : '';
    this.selectedDate = this.parseDate(this.value);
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

  onDateChange(value: Date | null): void {
    this.selectedDate = value instanceof Date && !Number.isNaN(value.getTime()) ? value : null;
    this.value = this.selectedDate ? this.formatValue(this.selectedDate) : '';
    this.onChange(this.value);
    this.onValidatorChange();
    this.markTouched();
    this.changeDetector.markForCheck();
  }

  markTouched(): void {
    this.onTouched();
  }

  private parseDate(value: string): Date | null {
    if (!value) return null;
    const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (dateOnly) {
      return new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]));
    }

    const localDateTime = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(value);
    if (localDateTime) {
      return new Date(
        Number(localDateTime[1]),
        Number(localDateTime[2]) - 1,
        Number(localDateTime[3]),
        Number(localDateTime[4]),
        Number(localDateTime[5]),
        Number(localDateTime[6] ?? 0)
      );
    }

    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  private formatValue(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    if (this.mode === 'date') return `${year}-${month}-${day}`;

    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  }
}
