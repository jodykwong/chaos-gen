/**
 * Device Manager - Handles device UUID generation and management
 * Story 6.1 Implementation
 */

import { v4 as uuidv4 } from 'uuid';
import { ConfigManager } from './config-manager.js';
import type { Device } from '../quota/quota-types.js';

/**
 * Device identification management
 */
export class DeviceManager {
  /**
   * Device registration validity period (30 days in milliseconds)
   */
  private static readonly DEVICE_VALIDITY_MS = 30 * 24 * 60 * 60 * 1000;

  /**
   * Get or create device ID
   * Returns existing device if valid, creates new one if expired or doesn't exist
   */
  static async getOrCreateDevice(): Promise<Device> {
    const device = await ConfigManager.getDevice();

    // Device exists and is still valid
    if (device && DeviceManager.isDeviceValid(device)) {
      return device;
    }

    // Create new device
    const newDevice = DeviceManager.createNewDevice();
    await ConfigManager.setDevice(newDevice);
    return newDevice;
  }

  /**
   * Create a new device with RFC 4122 v4 UUID
   */
  static createNewDevice(): Device {
    const now = new Date().toISOString();
    const validUntil = new Date(
      Date.now() + DeviceManager.DEVICE_VALIDITY_MS
    ).toISOString();

    return {
      id: uuidv4(),
      createdAt: now,
      validUntil: validUntil,
      isAnonymous: true
    };
  }

  /**
   * Check if device is still valid (not expired)
   */
  static isDeviceValid(device: Device): boolean {
    // Check if device has validUntil date
    if (!device.validUntil) {
      return false;
    }

    try {
      const validUntilTime = new Date(device.validUntil).getTime();
      const nowTime = Date.now();

      // Device is valid if current time is before validUntil
      return nowTime < validUntilTime;
    } catch {
      return false;
    }
  }

  /**
   * Get current device ID (or create if doesn't exist)
   */
  static async getDeviceId(): Promise<string> {
    const device = await DeviceManager.getOrCreateDevice();
    return device.id;
  }

  /**
   * Get device and check if it's new (just created)
   */
  static async getDeviceWithIsNew(): Promise<{ device: Device; isNew: boolean }> {
    const existingDevice = await ConfigManager.getDevice();
    const isNew = !existingDevice || !DeviceManager.isDeviceValid(existingDevice);

    const device = await DeviceManager.getOrCreateDevice();
    return { device, isNew };
  }

  /**
   * Get device validity status
   */
  static async getDeviceStatus(): Promise<{
    deviceId: string;
    isValid: boolean;
    daysRemaining: number;
    expiresAt: string;
  }> {
    const device = await DeviceManager.getOrCreateDevice();
    const isValid = DeviceManager.isDeviceValid(device);

    let daysRemaining = 0;
    if (isValid && device.validUntil) {
      const validUntilTime = new Date(device.validUntil).getTime();
      const nowTime = Date.now();
      daysRemaining = Math.ceil((validUntilTime - nowTime) / (24 * 60 * 60 * 1000));
    }

    return {
      deviceId: device.id,
      isValid,
      daysRemaining,
      expiresAt: device.validUntil
    };
  }
}
