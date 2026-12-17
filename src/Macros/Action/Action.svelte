<script lang="ts">
    import type {Action, UIComponent} from "../Data/action";
    import IconMinus from "@tabler/icons-svelte/icons/minus";
    import IconArrowBarToUp from "@tabler/icons-svelte/icons/arrow-bar-to-up";
    import IconArrowBarToDown from "@tabler/icons-svelte/icons/arrow-bar-to-down";
    import {getPrimaryThemeColor} from "../../utilities";
    import {createEventDispatcher} from "svelte";
    import Popup from "../../Components/Popup.svelte";
    import {v4} from "uuid";

    type MetadataValue = string | number | boolean | undefined;

    let {
        action = $bindable(),
        ordinal,
        fullyDefined = $bindable()
    }: {
        action: Action;
        ordinal: number;
        fullyDefined: boolean | undefined;
    } = $props();

    let metadata = $state<Record<string, MetadataValue>>({});
    action.metaData = metadata;
    let showPopup = $state(false);

    let iconColor = getPrimaryThemeColor();
    let iconSize = 15;
    let iconStroke = 4;
    const dispatch = createEventDispatcher();

    const actionUUID = v4();
    action.id += actionUUID;

    for (const component of action.ui as UIComponent[]) {
        component.id += actionUUID;

        if (component.required == null) {
            component.required = true;
        }

        if (component.type === "checkbox") {
            component.required = false;
            metadata[component.id] = false;
        }
    }

    const isFullyDefined = $derived(
        action.ui.every((component) => {
            if (!component.required) return true;

            const value = metadata[component.id];
            return value != null && String(value).length > 0;
        })
    );

    let lastPublished: boolean | undefined;

    $effect(() => {
        const defined = isFullyDefined;
        if (defined === lastPublished) return;

        lastPublished = defined;
        fullyDefined = defined;
    });
</script>

<div>
    <div class="action" on:click={() => showPopup = true}
         on:keydown={() => {}}>
        <div style="display: inline-flex; align-items: inherit;">
            {ordinal + 1}. {action.displayName}

            {#if !fullyDefined}
                <img style="width: 30px; padding-left: 15px;" src="../src/Images/Icons/Error.svg"
                     alt="Action Not Fully Defined">
            {/if}
        </div>

        <div class="buttons">
            <button on:click={(e) => {
                e.stopPropagation();
                dispatch('delete');
            }}>
                <IconMinus color={iconColor} size={iconSize} stroke={iconStroke}/>
            </button>

            <button on:click={(e) => {
                e.stopPropagation();
                dispatch('shiftup');
            }}>
                <IconArrowBarToUp color={iconColor} size={iconSize} stroke={iconStroke}/>
            </button>

            <button on:click={(e) => {
                e.stopPropagation();
                dispatch('shiftdown');
            }}>
                <IconArrowBarToDown color={iconColor} size={iconSize} stroke={iconStroke}/>
            </button>
        </div>
    </div>
    {#if action.ui && action.ui.length > 0}
        {@const debugAction = console.log("Rendering action:", action)}
        <Popup bind:show={showPopup}>
            <div class="popup">
                {#each action.ui as component}
                    <h3>{component.label}</h3>

                    {#if component.type === "string"}
                        <input id={component.id} bind:value={metadata[component.id]} type="text">
                    {:else if component.type === "number"}
                        <input id={component.id} bind:value={metadata[component.id]} type="number">
                    {:else if component.type === "options-select"}
                        <select id={component.id} bind:value={metadata[component.id]}>
                            <option hidden disabled selected></option>
                            {#each (component.options ?? []) as option}
                                <option value={option}>{option}</option>
                            {/each}
                        </select>
                    {:else if component.type === "checkbox"}
                        <input id={component.id} bind:checked={metadata[component.id]} type="checkbox">
                    {/if}
                {/each}

                <button class="popup-close" on:click={() => showPopup = false}>
                    <img src="../src/Images/Icons/Close.svg" alt="Close">
                </button>
            </div>
        </Popup>
    {/if}
</div>

<style>
    .popup-close {
        position: absolute;
        top: 0;
        right: 0;
        margin: 10px;
        background: none;
        border: none;
    }

    .popup-close > img {
        width: 40px;
    }

    .buttons {
        display: inline-flex;
        opacity: 0;
    }

    .buttons > button {
        margin: 5px;
        width: 35px;
        height: 35px;

        display: flex;
        justify-content: center;
        align-items: center;
        flex-wrap: wrap;

        background: var(--background-gray);
        border: none;
    }

    .buttons > button:hover {
        filter: brightness(150%);
    }

    @media (prefers-color-scheme: light) {
        .buttons > button {
            background: white;
        }
    }

    .action {
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: space-between;

        padding-left: 15px;
        border-radius: 5px;
    }

    .action:hover .buttons {
        opacity: 1;
    }

    .buttons:focus-within {
        opacity: 1;
    }

    .action:hover {
        background: var(--background-gray);
    }

    button:focus-visible {
        outline: dashed orange 2px;
    }
</style>