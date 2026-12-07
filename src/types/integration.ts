export type IntegrationScope = 'products:read' | 'full:read'

export type IntegrationKeyStatus = 'active' | 'revoked'

export interface IntegrationKey {
  id: string
  label: string
  key: string
  scope: IntegrationScope
  status: IntegrationKeyStatus
  createdAt: string
  lastCopiedAt?: string
}

export interface IntegrationKeyCreateInput {
  label: string
  scope: IntegrationScope
}
