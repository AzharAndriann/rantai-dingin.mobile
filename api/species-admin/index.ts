import { useResourceModule } from '../resource';
import type { Species, SpeciesPayload } from './types';
export const useSpeciesAdminModule = () =>
  useResourceModule<Species, SpeciesPayload>('species-admin', '/api/batches/species');
