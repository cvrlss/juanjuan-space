import { s } from "../app.js";
import { nav } from "../services/navigation";
import { mountView } from "../ui/mount";
import Bank from '../ui/Bank.vue'
function bank(){mountView(Bank,{category:nav.cat,list:s.list})}

export { bank };
