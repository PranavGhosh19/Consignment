import * as React from 'react';

import {cn} from '@/lib/utils';

const Textarea = React.forwardRef<HTMLTextAreaElement, React.ComponentProps<'textarea'>>(
  ({className, ...props}, ref) => {
    return (
      <textarea
        className={cn(
          'flex min-h-[80px] w-full rounded-md border border-[#13285A]/25 bg-white px-3 py-2 text-base text-[#13285A] font-medium shadow-sm ring-offset-background placeholder:text-[#13285A]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A12] focus-visible:border-[#FF5A12] focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:bg-[#EAE4D9] disabled:text-[#13285A]/60 disabled:border-[#13285A]/15 md:text-sm',
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Textarea.displayName = 'Textarea';

export {Textarea};
