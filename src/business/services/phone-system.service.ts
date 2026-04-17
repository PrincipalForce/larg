import { TwilioResourceRepository } from '../../data/repositories/twilio-resource.repository';
import { ARGExperienceRepository } from '../../data/repositories/arg-experience.repository';
import { CreateTwilioResourceRequest } from '../types';
import { createTwilioResourceSchema } from '../validators';
import { phoneConfigSchema, ivrFlowConfigSchema } from '../validators/json-schemas';
import { NotFoundError, AuthorizationError, ExternalServiceError } from '../errors';
import { Twilio } from 'twilio';
import config from '../../config/environment';
import logger from '../../config/logger';

export class PhoneSystemService {
  private twilioClient: Twilio;

  constructor(
    private twilioRepository: TwilioResourceRepository,
    private argRepository: ARGExperienceRepository
  ) {
    this.twilioClient = new Twilio(
      config.TWILIO_ACCOUNT_SID,
      config.TWILIO_AUTH_TOKEN
    );
  }

  async provisionPhoneNumber(userId: string, request: CreateTwilioResourceRequest) {
    const validated = createTwilioResourceSchema.parse(request);
    
    // Verify user owns the ARG
    await this.verifyARGOwnership(userId, validated.argExperienceId);
    
    // Validate phone configuration
    phoneConfigSchema.parse(validated.configuration);
    
    try {
      logger.info('Provisioning phone number', { 
        userId, 
        argId: validated.argExperienceId,
        phoneNumber: validated.phoneNumber 
      });
      
      // Purchase phone number from Twilio
      const phoneNumber = await this.twilioClient.incomingPhoneNumbers.create({
        phoneNumber: validated.phoneNumber,
        voiceUrl: `${config.BASE_URL}/webhooks/twilio/voice`,
        smsUrl: `${config.BASE_URL}/webhooks/twilio/sms`
      });

      // Store resource in database
      const resource = await this.twilioRepository.create({
        ...validated,
        twilioSid: phoneNumber.sid,
        resourceType: 'PHONE_NUMBER'
      });

      logger.info('Phone number provisioned successfully', { 
        resourceId: resource.id,
        twilioSid: phoneNumber.sid 
      });

      return resource;
    } catch (error: any) {
      logger.error('Failed to provision phone number', { 
        userId,
        phoneNumber: validated.phoneNumber,
        error: error.message 
      });
      throw new ExternalServiceError('Twilio', error.message);
    }
  }

  async createIVRFlow(userId: string, request: CreateTwilioResourceRequest) {
    const validated = createTwilioResourceSchema.parse(request);
    
    // Verify user owns the ARG
    await this.verifyARGOwnership(userId, validated.argExperienceId);
    
    // Validate IVR configuration
    ivrFlowConfigSchema.parse(validated.configuration);
    
    try {
      logger.info('Creating IVR flow', { 
        userId, 
        argId: validated.argExperienceId 
      });
      
      // Create Twilio Studio Flow
      const flow = await this.twilioClient.studio.v2.flows.create({
        friendlyName: `ARG IVR Flow - ${Date.now()}`,
        definition: validated.configuration.flowDefinition,
        status: 'published'
      });

      const resource = await this.twilioRepository.create({
        ...validated,
        twilioSid: flow.sid,
        resourceType: 'IVR_FLOW'
      });

      logger.info('IVR flow created successfully', { 
        resourceId: resource.id,
        flowSid: flow.sid 
      });

      return resource;
    } catch (error: any) {
      logger.error('Failed to create IVR flow', { 
        userId,
        error: error.message 
      });
      throw new ExternalServiceError('Twilio', error.message);
    }
  }

  async getARGResources(userId: string, argId: string) {
    // Verify user owns the ARG
    await this.verifyARGOwnership(userId, argId);
    return await this.twilioRepository.findByArgId(argId);
  }

  async getCallLogs(userId: string, resourceId: string, limit: number = 50, offset: number = 0) {
    // Verify user owns the resource
    await this.verifyResourceOwnership(userId, resourceId);
    return await this.twilioRepository.getCallLogs(resourceId, limit, offset);
  }

  async handleIncomingCall(callSid: string, from: string, to: string) {
    logger.info('Incoming call received', { callSid, from, to });
    
    // Find the resource by phone number
    const resource = await this.twilioRepository.findByPhoneNumber(to);
    if (!resource) {
      logger.warn('No resource found for phone number', { phoneNumber: to });
      return this.generateDefaultResponse();
    }

    // Log the call
    await this.twilioRepository.logCall({
      twilioResourceId: resource.id,
      callSid,
      fromNumber: from,
      toNumber: to,
      status: 'in-progress'
    });

    // Generate TwiML response based on configuration
    return this.generateTwiMLResponse(resource.configuration);
  }

  async handleIncomingSMS(messageSid: string, from: string, to: string, body: string) {
    logger.info('Incoming SMS received', { messageSid, from, to });
    
    // Sanitize message body for logging
    const sanitizedBody = body.substring(0, 100);
    
    // Find the resource by phone number
    const resource = await this.twilioRepository.findByPhoneNumber(to);
    if (!resource) {
      logger.warn('No resource found for SMS phone number', { phoneNumber: to });
      return;
    }

    // Log the message
    await this.twilioRepository.logMessage({
      twilioResourceId: resource.id,
      messageSid,
      fromNumber: from,
      toNumber: to,
      body,
      status: 'received',
      direction: 'inbound'
    });

    // Process message based on configuration
    await this.processIncomingSMS(resource, from, body);
  }

  private async verifyARGOwnership(userId: string, argId: string): Promise<void> {
    const arg = await this.argRepository.findById(argId);
    if (!arg) {
      throw new NotFoundError('ARG experience');
    }
    
    if (arg.creatorId !== userId) {
      throw new AuthorizationError('Only the ARG creator can manage phone resources');
    }
  }

  private async verifyResourceOwnership(userId: string, resourceId: string): Promise<void> {
    const resource = await this.twilioRepository.findById(resourceId);
    if (!resource) {
      throw new NotFoundError('Twilio resource');
    }
    
    const arg = await this.argRepository.findById(resource.argExperienceId);
    if (!arg || arg.creatorId !== userId) {
      throw new AuthorizationError('Access denied to this resource');
    }
  }

  private generateDefaultResponse() {
    return `<?xml version="1.0" encoding="UTF-8"?>
      <Response>
        <Say>Thank you for calling. This number is not configured.</Say>
        <Hangup/>
      </Response>`;
  }

  private generateTwiMLResponse(configuration: any) {
    // Escape XML content to prevent injection
    const escapeXml = (str: string) => {
      return str.replace(/[<>&'"]/g, (c) => {
        switch (c) {
          case '<': return '&lt;';
          case '>': return '&gt;';
          case '&': return '&amp;';
          case "'": return '&apos;';
          case '"': return '&quot;';
          default: return c;
        }
      });
    };

    const greeting = escapeXml(configuration.greeting || 'Welcome to the ARG experience.');
    const prompt = escapeXml(configuration.prompt || 'Press any key to continue.');

    return `<?xml version="1.0" encoding="UTF-8"?>
      <Response>
        <Say>${greeting}</Say>
        <Gather numDigits="1" action="/webhooks/twilio/gather">
          <Say>${prompt}</Say>
        </Gather>
      </Response>`;
  }

  private async processIncomingSMS(resource: any, from: string, body: string) {
    const config = resource.configuration;
    
    if (config.autoReply && config.autoReplyMessage) {
      try {
        await this.sendSMS(resource.phoneNumber, from, config.autoReplyMessage);
      } catch (error) {
        logger.error('Failed to send auto-reply SMS', { error });
      }
    }

    // Process keyword responses
    if (config.keywords && Array.isArray(config.keywords)) {
      const lowerBody = body.toLowerCase();
      for (const keywordConfig of config.keywords) {
        if (lowerBody.includes(keywordConfig.keyword.toLowerCase())) {
          try {
            await this.sendSMS(resource.phoneNumber, from, keywordConfig.response);
            break;
          } catch (error) {
            logger.error('Failed to send keyword response SMS', { error });
          }
        }
      }
    }
  }

  private async sendSMS(from: string, to: string, body: string) {
    try {
      return await this.twilioClient.messages.create({
        from,
        to,
        body: body.substring(0, 1600) // SMS length limit
      });
    } catch (error: any) {
      throw new ExternalServiceError('Twilio', error.message);
    }
  }
}
