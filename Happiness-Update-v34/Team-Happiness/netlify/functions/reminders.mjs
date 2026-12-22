import {getStore} from '@netlify/blobs'
import {reminders} from '../../lib/push.mjs'
export const config={schedule:'0 10 * * *'}
export default async function run(){
 await reminders(getStore({name:'team-happiness',consistency:'strong'}),process.env.CLUB_OWNER_UID?.trim())
}
