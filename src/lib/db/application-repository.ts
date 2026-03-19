/**
 * Application data access layer.
 *
 * Provides CRUD operations for applications and timeline events using Drizzle ORM.
 * All methods require userId for tenant isolation (no cross-user data leakage).
 */
import type { CreateApplicationInput, UpdateApplicationInput } from './application-schema';

export interface ApplicationRow {
  id: string;
  userId: string;
  companyName: string;
  roleTitle: string;
  status: string;
  resumeId: string | null;
  jdId: string | null;
  matchScore: number | null;
  notes: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface ApplicationEventRow {
  id: string;
  applicationId: string;
  fromStatus: string | null;
  toStatus: string;
  occurredAt: string;
  createdAt: string;
}

export const applicationRepository = {
  async findAllByUser(_userId: string): Promise<ApplicationRow[]> {
    // TODO: implement
    return [];
  },

  async findById(_userId: string, _id: string): Promise<ApplicationRow | null> {
    // TODO: implement
    return null;
  },

  async create(_userId: string, _input: CreateApplicationInput): Promise<ApplicationRow> {
    // TODO: implement
    throw new Error('Not implemented');
  },

  async update(
    _userId: string,
    _id: string,
    _updates: UpdateApplicationInput
  ): Promise<ApplicationRow | null> {
    // TODO: implement
    return null;
  },

  async updateStatus(
    _userId: string,
    _id: string,
    _newStatus: string,
    _sortOrder: number
  ): Promise<ApplicationRow | null> {
    // TODO: implement
    return null;
  },

  async remove(_userId: string, _id: string): Promise<boolean> {
    // TODO: implement
    return false;
  },

  async getEvents(
    _userId: string,
    _applicationId: string
  ): Promise<ApplicationEventRow[]> {
    // TODO: implement
    return [];
  },

  async updateEventDate(
    _userId: string,
    _applicationId: string,
    _eventId: string,
    _occurredAt: string
  ): Promise<ApplicationEventRow | null> {
    // TODO: implement
    return null;
  },
};
