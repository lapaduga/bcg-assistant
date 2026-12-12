import type { HTMLAttributes, ReactNode } from 'react';

interface CardProps extends HTMLAttributes<HTMLElement> {
  children: ReactNode;
  tone?: 'default' | 'blue' | 'green' | 'warning' | 'danger';
}

export function Card({ children, tone = 'default', className = '', ...props }: CardProps) {
  return (
    <section className={`card card--${tone} ${className}`} {...props}>
      {children}
    </section>
  );
}
