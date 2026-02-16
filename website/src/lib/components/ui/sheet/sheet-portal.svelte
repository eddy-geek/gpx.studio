<script lang="ts">
    import { Dialog as SheetPrimitive } from 'bits-ui';
    import { cn } from '$lib/utils.js';

    type $$Props = SheetPrimitive.PortalProps & { class?: string };

    let className: $$Props['class'] = undefined;
    export { className as class };
</script>

<SheetPrimitive.Portal {...$$restProps}>
    <div class={cn(className)}>
        <slot />
    </div>
</SheetPrimitive.Portal>
