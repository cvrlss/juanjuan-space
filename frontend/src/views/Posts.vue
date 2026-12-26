<script setup lang="ts">
import {computed,onBeforeUnmount,ref,shallowRef,watch} from 'vue'
import {site} from '../services/publish'
import {listCopies,forgetCopy,type Copy} from '../services/postRecovery'
import {s} from '../stores/study'
import {art} from '../stores/content'
import {listing,readPost,type Kind,type Post,type Summary} from '../services/posts'
import {go} from '../router/actions'
import SpaceFrame from '../components/SpaceFrame.vue'
import Icon from '../components/Icon.vue'
import ProjectCover from '../components/ProjectCover.vue'
import PostBody from '../components/PostBody.vue'
import PostEditor from '../components/PostEditor.vue'

const props=defineProps<{kind:Kind;postId:number}>()
const essay=props.kind==='essay'
const name=essay?'随笔':'我的项目'
const route=essay?'essays':'projects'
const guest=ref(false)
const author=computed(()=>site.owner&&!guest.value)
const items=shallowRef<Summary[]>([])
const post=shallowRef<Post>()
const more=ref(false),busy=ref(false),error=ref('')
const editId=ref<number>()
const copies=shallowRef<Copy[]>([])
const recovering=shallowRef<Copy>()
function updateCopies(){copies.value=author.value?listCopies(props.kind):[]}
function restore(copy:Copy){
 recovering.value=copy
 editId.value=copy.id
}
function discard(copy:Copy){
 if(!confirm('删除这份仅在本机的暂存？已保存的草稿和公开版不受影响。'))return
 try{forgetCopy(copy);updateCopies()}catch{error.value='未能删除本机暂存，请稍后重试。'}
}
function closeEditor(){
 editId.value=undefined
 recovering.value=undefined
 updateCopies()
}
let request:AbortController|undefined
const year=(row:Summary)=>stamp(row).getFullYear()
const stamp=(row:Summary)=>new Date((row.updated??row.published??0)*1000)
const when=(row:Summary)=>stamp(row).toLocaleDateString('zh-CN',{month:'long',day:'numeric'})
const label=(row:Summary)=>row.published?(row.hasDraft?'有未发布修改':'已发布'):'私密草稿'
const excerpt=(row:Summary)=>(row.excerpt||'').replace(/[#*_`~>]/g,'').slice(0,145)+((row.excerpt?.length||0)>145?'…':'')
const href=(id:number)=>'#/'+route+'/'+id
async function load(next=false){
 request?.abort()
 if(!props.postId)updateCopies()
 const job=request=new AbortController()
 busy.value=true;error.value=''
 if(!next){items.value=[];more.value=false;post.value=undefined}
 try{
  if(props.postId){
   // A shared URL always resolves to the public version, even for the owner.
   const data=await readPost(props.kind,props.postId,false,job.signal)
   if(job.signal.aborted)return
   post.value=data
   document.title=data.content.title+' · 卷卷空间'
  }else{
   const page=await listing(props.kind,author.value,items.value.length,job.signal)
   if(job.signal.aborted)return
   items.value=next?items.value.concat(page.items.filter(r=>!items.value.some(i=>i.id===r.id))):page.items
   more.value=page.more
  }
 }catch(e){
  if(!job.signal.aborted)error.value=(e as {status?:number}).status===404?'这篇内容尚未发布或已撤下。':(e as Error).message
 }finally{if(!job.signal.aborted)busy.value=false}
}
watch(()=>!props.postId&&author.value,()=>load(),{immediate:true})
onBeforeUnmount(()=>request?.abort())
function saved(){
 closeEditor()
 if(props.postId)go(route)
 else {void load();window.scrollTo(0,0)}
}
</script>
<template>
 <SpaceFrame>
  <div class="postsPage" :class="{projects:!essay}">
   <div class="postTools">
    <button class="backLink" data-act="go" :data-v="postId?route:'portal'"><Icon name="arr"/>{{postId?name:'个人空间'}}</button>
    <button v-if="!site.owner" class="loginLink" data-act="login">站长登录</button>
    <button v-else class="loginLink" data-act="settings" aria-label="站长设置"><Icon name="settings" size="sm"/>管理</button>
   </div>
   <template v-if="!postId">
    <div class="subIntro">
     <img class="emblem" :src="essay?art.desk.journal:art.desk.project" alt="" width="128" height="99"/>
     <div><h1>{{name}}</h1><small lang="en">{{essay?'JOURNAL':'PROJECTS'}}</small></div>
    </div>
    <div v-if="site.owner||essay" class="postTools toolsLine">
     <button v-if="essay" class="minor" data-act="go" data-v="notes"><Icon name="book" size="sm"/>{{site.owner?'私人笔记':'本机笔记'}}</button>
     <template v-if="site.owner">
      <button class="minor previewToggle" @click="guest=!guest">{{guest?'返回管理':'访客视图'}}</button>
      <button v-if="author" class="inkBtn" @click="editId=0"><Icon name="plus" size="sm"/>{{essay?'写随笔':'添加项目'}}</button>
     </template>
    </div>
    <aside v-if="author&&copies.length" class="pendingPosts" aria-label="本机暂存">
     <div v-for="copy in copies" :key="copy.slot" class="localCopy">
      <span><small>本机暂存 · {{new Date(copy.at).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})}}</small>
       <b>{{copy.content.title||'未命名'+name}}</b>
      </span>
      <button class="minor recoverPost" @click="restore(copy)">继续编辑</button>
      <button class="minor" @click="discard(copy)">丢弃</button>
     </div>
    </aside>
    <div v-for="(row,i) in items" :key="row.id" class="postEntry">
     <h2 v-if="essay&&(i===0||year(items[i-1])!==year(row))" class="year">{{year(row)}}</h2>
     <div class="postRow" :class="{workRow:!essay}">
      <component :is="author&&row.hasDraft?'button':'a'" class="rowLink"
        :href="author&&row.hasDraft?undefined:href(row.id)" :data-act="author&&row.hasDraft?undefined:'post'"
        :data-v="route+'/'+row.id" @click="author&&row.hasDraft&&(editId=row.id)">
       <time v-if="essay">{{when(row)}}</time>
       <ProjectCover v-else :cover="row.cover"/>
       <span class="entryText">
        <strong>{{row.title}}</strong>
        <span v-if="author" class="publication" :class="{savedDraft:row.hasDraft}">{{label(row)}}</span>
        <template v-if="!essay">
         <span class="excerpt">{{excerpt(row)}}</span>
         <span v-if="row.tech" class="tech">{{row.tech}}</span>
         <span class="look">{{author&&row.hasDraft?'打开草稿':'查看项目'}} <Icon name="arr" size="sm"/></span>
        </template>
       </span>
       <Icon v-if="essay&&!author" name="arr"/>
      </component>
      <div v-if="author" class="manageLinks">
       <a v-if="row.hasDraft&&row.published" data-act="post" :data-v="route+'/'+row.id" :href="href(row.id)">公开版</a>
       <button class="minor editPost" @click="editId=row.id"><Icon name="pen" size="sm"/>编辑</button>
      </div>
     </div>
    </div>
    <template v-if="!busy&&!error&&!items.length">
     <section v-if="!essay" class="postRow workRow builtinProject" aria-label="项目展示">
      <a class="rowLink" href="#/study" data-act="go" data-v="home">
       <ProjectCover :cover="s.dark?'night':'cat'"/>
       <span class="entryText">
        <strong>卷卷空间</strong>
        <span class="excerpt">在电脑上整理面试题，出门后用手机接着读。这里放着我的八股笔记、源码精读和 Java 练习。</span>
        <span class="tech">Vue · TypeScript · SQLite</span>
        <span class="look">体验学习空间 <Icon name="arr" size="sm"/></span>
       </span>
      </a>
     </section>
     <div v-else-if="!author||!copies.length" class="nothing">
      <p>{{author?'写下第一篇随笔':'还没有公开的随笔'}}</p>
      <small v-if="author">保存草稿仅自己可见，发布后访客才能阅读。</small>
      <button v-else class="look" data-act="go" data-v="home">先去学习空间 <Icon name="arr" size="sm"/></button>
     </div>
    </template>
    <button v-if="more&&!busy&&!error" class="minor moreBtn" @click="load(true)">加载更多 <Icon name="down" size="sm"/></button>
   </template>
   <article v-else-if="post" class="singlePost">
    <div class="postTools">
     <span v-if="post.published">{{new Date(post.published*1000).toLocaleDateString('zh-CN',{dateStyle:'long'})}}</span>
     <button v-if="site.owner" class="minor editPost" @click="editId=post.id"><Icon name="pen" size="sm"/>编辑</button>
    </div>
    <PostBody :content="post.content"/>
    <span class="footSeal" aria-hidden="true"><svg viewBox="0 0 32 32"><use href="#paw"/></svg></span>
   </article>
   <p v-if="busy" class="emptyPosts" role="status">正在加载…</p>
   <p v-if="error" class="emptyPosts" role="alert">{{error}} <button class="minor" @click="load(!!items.length)">重试</button></p>
  </div>
  <PostEditor v-if="site.owner&&editId!==undefined" :kind="kind" :id="editId" :recovery="recovering" @saved="saved" @close="closeEditor"/>
 </SpaceFrame>
</template>
<style scoped src="../styles/posts.css"></style>
