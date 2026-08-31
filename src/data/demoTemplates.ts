import type { ClaimFormFields } from '@/types/claim'

/**
 * Sample claim form values used by "Demo Mode" so an engineer can exercise
 * the full pipeline without hand-typing a claim every time. Rotates through
 * a couple of templates so repeated demo runs don't look identical.
 */
const DEMO_TEMPLATES: ClaimFormFields[] = [
  {
    claimantName: 'Maria Ferreira',
    policyNumber: 'POL-48213-AX',
    claimDate: new Date().toISOString().slice(0, 10),
    incidentLocation: 'Lot 4, Coimbatore–Avinashi Rd, Tamil Nadu',
    reportedDamageDescription: 'Minor scratch on rear bumper from a parking-lot collision.',
    vehicleOrPropertyId: 'TN-38-BQ-7741',
  },
  {
    claimantName: 'David Okonkwo',
    policyNumber: 'POL-91027-HM',
    claimDate: new Date().toISOString().slice(0, 10),
    incidentLocation: '221 Maple Grove Ct, Austin, TX',
    reportedDamageDescription: 'Hail damage to roof shingles and gutter on the north face.',
    vehicleOrPropertyId: 'PROP-778213',
  },
  {
    claimantName: 'Priya Natarajan',
    policyNumber: 'POL-30456-QW',
    claimDate: new Date().toISOString().slice(0, 10),
    incidentLocation: 'Ring Road Service Ln, Bengaluru, KA',
    reportedDamageDescription: 'Front-left fender dented after reversing into a bollard.',
    vehicleOrPropertyId: 'KA-05-MJ-1123',
  },
]

let cursor = 0

/** Returns the next demo template, cycling so consecutive clicks vary. */
export function nextDemoTemplate(): ClaimFormFields {
  const template = DEMO_TEMPLATES[cursor % DEMO_TEMPLATES.length]
  cursor += 1
  return { ...template }
}

export const EMPTY_FORM_FIELDS: ClaimFormFields = {
  claimantName: '',
  policyNumber: '',
  claimDate: '',
  incidentLocation: '',
  reportedDamageDescription: '',
  vehicleOrPropertyId: '',
}
