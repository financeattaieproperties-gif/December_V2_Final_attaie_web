"use client";

import React, { useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { AlertCircle } from 'lucide-react';
import { Button } from '../ui/Button';
import { enqueueInquiry } from '../../lib/inquiryOutbox';
import { InquiryDeliveryStatus } from './InquiryDeliveryStatus';
import { useTranslation } from 'react-i18next';

const inquirySchema = z.object({
  name: z.string().min(2, 'inquiryForm.nameRequired'),
  email: z.string().email('inquiryForm.invalidEmail'),
  phone: z.string().min(8, 'inquiryForm.phoneRequired'),
  message: z.string().optional(),
});

type InquiryFormValues = z.infer<typeof inquirySchema>;

export const InquiryForm = ({ propertyId, propertyName }: { propertyId?: string, propertyName?: string }) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { t } = useTranslation();
  const formId = useId();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const { register, handleSubmit, formState: { errors }, reset } = useForm<InquiryFormValues>({
    resolver: zodResolver(inquirySchema)
  });

  const onSubmit = async (data: InquiryFormValues) => {
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      await enqueueInquiry({
        ...data,
        propertyId,
        propertyName
      });
      reset();
    } catch (_error) {
      setSubmitError(t('inquiryDelivery.storageError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="ap-ui-panel p-5 sm:p-6"
    >
      <h3 className="font-heading text-xl font-bold text-brand-navy mb-4">
        {propertyName ? t('inquiryForm.about', { propertyName }) : t('inquiryForm.title')}
      </h3>

      <InquiryDeliveryStatus propertyId={propertyId} />
        <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label htmlFor={`${formId}-name`} className="block text-sm font-semibold text-neutral-600 mb-1.5">
              {t('inquiryForm.name')}
            </label>
            <input
              id={`${formId}-name`}
              {...register('name')}
              autoComplete="name"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? `${formId}-name-error` : undefined}
              className={`ap-ui-input w-full transition-colors duration-200 ${
                errors.name
                  ? 'border-red-500 focus:ring-2 focus:ring-red-500 focus:border-red-500'
                  : 'border-neutral-300 focus:ring-2 focus:ring-brand-gold focus:border-brand-gold'
              } outline-none`}
            />
            {errors.name && (
              <p id={`${formId}-name-error`} role="alert" className="flex items-center gap-1 text-red-700 text-xs mt-1.5 font-medium">
                <AlertCircle size={12} aria-hidden="true" />
                {t(errors.name.message || 'inquiryForm.nameRequired')}
              </p>
            )}
          </div>

          <div>
            <label htmlFor={`${formId}-email`} className="block text-sm font-semibold text-neutral-600 mb-1.5">
              {t('inquiryForm.email')}
            </label>
            <input
              id={`${formId}-email`}
              {...register('email')}
              autoComplete="email"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? `${formId}-email-error` : undefined}
              type="email"
              className={`ap-ui-input w-full transition-colors duration-200 ${
                errors.email
                  ? 'border-red-500 focus:ring-2 focus:ring-red-500 focus:border-red-500'
                  : 'border-neutral-300 focus:ring-2 focus:ring-brand-gold focus:border-brand-gold'
              } outline-none`}
            />
            {errors.email && (
              <p id={`${formId}-email-error`} role="alert" className="flex items-center gap-1 text-red-700 text-xs mt-1.5 font-medium">
                <AlertCircle size={12} aria-hidden="true" />
                {t(errors.email.message || 'inquiryForm.invalidEmail')}
              </p>
            )}
          </div>

          <div>
            <label htmlFor={`${formId}-phone`} className="block text-sm font-semibold text-neutral-600 mb-1.5">
              {t('inquiryForm.phone')}
            </label>
            <input
              id={`${formId}-phone`}
              {...register('phone')}
              autoComplete="tel"
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={errors.phone ? `${formId}-phone-error` : undefined}
              type="tel"
              className={`ap-ui-input w-full transition-colors duration-200 ${
                errors.phone
                  ? 'border-red-500 focus:ring-2 focus:ring-red-500 focus:border-red-500'
                  : 'border-neutral-300 focus:ring-2 focus:ring-brand-gold focus:border-brand-gold'
              } outline-none`}
            />
            {errors.phone && (
              <p id={`${formId}-phone-error`} role="alert" className="flex items-center gap-1 text-red-700 text-xs mt-1.5 font-medium">
                <AlertCircle size={12} aria-hidden="true" />
                {t(errors.phone.message || 'inquiryForm.phoneRequired')}
              </p>
            )}
          </div>

          <div>
            <label htmlFor={`${formId}-message`} className="block text-sm font-semibold text-neutral-600 mb-1.5">
              {t('inquiryForm.message')}
            </label>
            <textarea
              id={`${formId}-message`}
              {...register('message')}
              rows={4}
              className="ap-ui-input w-full focus:ring-2 focus:ring-brand-gold focus:border-brand-gold outline-none resize-none transition-colors duration-200"
            />
          </div>

          {submitError && (
            <p role="alert" className="flex items-center gap-1 text-red-700 text-xs font-medium">
              <AlertCircle size={12} aria-hidden="true" />
              {submitError}
            </p>
          )}

          <Button type="submit" loading={isSubmitting} className="w-full">
            {isSubmitting ? t('inquiryDelivery.saving') : t('inquiryForm.send')}
          </Button>
        </form>
    </div>
  );
};
