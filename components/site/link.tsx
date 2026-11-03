import type { ComponentPropsWithoutRef } from 'react';
// Native navigation also supports direct links and hosts without a client router.
export default function Link(props:ComponentPropsWithoutRef<'a'>){return <a {...props}/>}
