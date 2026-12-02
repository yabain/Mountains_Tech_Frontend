export type PartnerType = 'INSTITUTIONAL' | 'TECHNICAL' | 'FINANCIAL' | 'MEDIA';
export type PartnerStatus = 'ACTIVE' | 'INACTIVE';

export interface Partner {
  id: string;
  name: string;
  logoUrl?: string;
  website?: string;
  description?: string;
  type?: PartnerType;
  status?: PartnerStatus;
  order?: number;
}
