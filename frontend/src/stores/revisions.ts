import {shallowReactive} from 'vue'
import type {Edits} from './content'

// The catalog and readers share these snapshots without importing network or UI code.
export const published:Edits={}
export const versions=shallowReactive<Record<string,number>>({})
