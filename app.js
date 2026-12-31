'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const DATA=JSON.parse($('#referenceData').textContent), C=DATA.cases
const ids=[['retry','no_error'],['approval','loop'],['truncated','history']]
const revision='ca97e7d96849d76ee5459cce69d433e7a9f75e51'
const src='https://github.com/google/adk-go/',pr=[3185,3231,3042]
const ci='https://github.com/jabrailkhalil/adk-go/actions/runs/52928007054'
const allIds=ids.flat(),baseIds=ids.map(a=>a[0])
const entry=new URLSearchParams(location.search)
let en=entry.get('lang')!=='ru'
const t=(r,e)=>en?e:r
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const link=(url,txt)=>'<a rel="noopener noreferrer" target="_blank" href="'+esc(url)+'">'+txt+icon('link',14)+'</a>'
const json=v=>'<pre class="json" tabindex="0">'+esc(JSON.stringify(v,null,2))+'</pre>'
const pad=n=>String(n).padStart(2,'0')
const screen=$('#lab')
let id=baseIds.includes(entry.get('case'))?entry.get('case'):'retry'
let mode='events', answers={},checked={},finish=false,lastFocus
const n=()=>ids.findIndex(p=>p.includes(id)), alt=()=>ids[n()][1]===id
const labels=()=>[t("Повтор вызова","Retry"),t("Участие человека","Human approval"),t("Усечение данных","Truncation")]
const topics=()=>[
 [t("Почему агент повторил вызов?","Why did the agent retry?"),t("Покупатель спросил цену товара A17. Прочитайте журнал и предскажите, как ADK оценит эту сессию.","A shopper asked for the price of A17. Read the event log and predict how ADK will classify the session.")],
 [t("Что меняет пауза на согласование?","What changes after approval?"),t("Агент проверил заказ и дождался решения человека. Сравните два хода диалога и сессию целиком.","An agent checked the order and waited for a person to approve it. Compare the two turns with the whole session.")],
 [t("Какие данные можно оценивать?","Which turns can you score?"),t("У двух событий стоит флаг is_truncated. Разберите, какие из них попадут в итоговую трассу.","Two events have the is_truncated flag. Work out which ones contribute to the reconstructed trace.")]
][n()]
const controls=()=>[
 [t("Если потерять строку ошибки?","What if the error row goes missing?"),t("Я убрал TOOL_ERROR из копии журнала. Оба запуска инструмента остались. Как изменится отчёт?","I removed TOOL_ERROR from a copy of the log. Both starts are still there. What will the report show?")],
 [t("А если это действительно цикл?","What if it really is a loop?"),t("Теперь агент проверяет один заказ три раза подряд, не дожидаясь подтверждения. Посмотрите на аргументы вызовов.","This time the agent checks the same order three times without pausing for approval. Compare the arguments.")],
 [t("Что, если сократили только историю?","What if only the history was clipped?"),t("Оставим результат инструмента целым и сократим только историю в запросе к модели. Текст ответа тот же.","The original tool result is intact. Only the history in the model request is shortened. The visible answer is unchanged.")]
][n()]
function quiz(k=id){
 const s=C[k].v_eval_session[0],turns=C[k].v_eval_turn
 const yes=[true,false],count=[1,2,3]
 const calls=[t("Сколько вызовов инструмента учтёт ADK?","How many tool calls will ADK count?"),count,s.tool_call_count,'tool_call_count']
 const ready=[t("Можно ли оценивать всю сессию?","Is the whole session ready to score?"),yes,s.eval_ready,'eval_ready']
 const first=[t("Можно ли оценивать первый ход?","Can you score the first turn?"),yes,turns[0].eval_ready,'i0 · eval_ready']
 const second=[t("Можно ли оценивать второй ход?","Can you score the second turn?"),yes,turns[1]?.eval_ready,'i1 · eval_ready']
 switch(k){
 case 'retry':return [calls,[t("Останется ли в отчёте признак ошибки?","Will the report flag an error?"),yes,s.has_error,'has_error'],ready]
 case 'no_error':return [calls,[t("Сколько ошибок инструмента видно?","How many tool errors are visible?"),[0,1,2],s.tool_error_count,'tool_error_count'],ready]
 case 'approval':return [calls,[t("Какие ходы готовы к оценке по отдельности?","Which turns can you score on their own?"),['neither','first','second','both'],turns[0].eval_ready?(turns[1].eval_ready?'both':'first'):(turns[1].eval_ready?'second':'neither'),'i0 / i1 · eval_ready'],ready]
 case 'loop':return [calls,[t("Сработает ли детектор цикла?","Will the loop detector fire?"),yes,s.has_tool_loop,'has_tool_loop'],ready]
 default:return [first,second,ready]
 }
}
const answer=v=>typeof v==='boolean'?(v?t('Да','Yes'):t('Нет','No')):({neither:t('Ни один','Neither'),first:t('Первый','First'),second:t('Второй','Second'),both:t('Оба','Both')})[v]??String(v)
const score=k=>quiz(k).filter((q,i)=>answers[k]?.[i]===q[2]).length
function lesson(k=id){return {
 retry:[t("Ошибка осталась в истории","The error stays in the trace"),t("После тайм-аута второй запрос вернул $24. Оба запуска учтены, а ошибка сохранилась. Разговор завершён, поэтому его можно оценивать.","The second lookup returned $24 after a timeout. Both starts count and the error stays visible. The conversation finished, so it is ready to score."),t("Между попытками ищите function_response с ролью user и полем error. Автор события — агент shop.","Look for a function_response with role user and an error between the attempts. Its author is the shop agent.")],
 no_error:[t("Пропуск меняет отчёт","A missing event changes the report"),t("Вызовов два, ошибок в журнале нет. По такой трассе нельзя определить причину повтора. Даже eval_ready не гарантирует полноту исходных логов.","Two calls, zero recorded errors. This trace cannot explain the retry. Even eval_ready cannot certify that the source log is complete."),t("Я удалил строку из примера. Отдельно Go проверяет конфигурацию при создании представлений. Непустой EventAllowlist без TOOL_ERROR будет отклонён.","I removed one synthetic row. Separately, when creating evaluation views, Go rejects a nonempty EventAllowlist that omits TOOL_ERROR.")],
 approval:[t("Два хода дополняют друг друга","Two halves make one conversation"),t("Первый ход прервался до ответа агента. Второй начался с ответа на запрос подтверждения. По отдельности оба неполны. Сессия связывает их и готова к оценке.","The first turn paused before an agent response. The second resumed with a function response. Each is incomplete on its own. The session pairs them and is ready."),t("Из двух запусков учитывается только check_order. Запрос и результат согласования видны в трассе. Откройте правила подсчёта, чтобы увидеть четыре исключения.","Only check_order counts. The approval request and its completion remain visible. Open the counting rules to see all four exclusions.")],
 loop:[t("Цикл тоже можно оценить","A loop can still be scored"),t("Три одинаковых запуска check_order подряд дают has_tool_loop = true. Диалог завершён, и его можно оценивать. Так повтор попадёт в анализ.","Three identical consecutive check_order calls set has_tool_loop to true. The conversation is complete, so evaluation can still catch this behavior."),t("Запрос человеку HITL_*_REQUEST прервал бы серию. Сам по себе запуск исключённого помощника её не прерывает.","A HITL_*_REQUEST would break the run. The excluded helper start alone would not.")],
 truncated:[t("Пострадал первый ход","The first turn is affected"),t("В первом ходе усечён результат инструмента, вошедший в трассу. Это исключает первый ход и всю сессию. Во втором сокращена только история LLM_REQUEST, и его можно оценивать.","The clipped tool result contributes to the trace. It rules out the first turn and the full session. Turn two only has shortened LLM_REQUEST history and stays eligible."),t("В итоговом отчёте учитываются пометки только тех событий, у которых event_content IS NOT NULL.","Only flags on rows with event_content IS NOT NULL affect the reconstructed trace.")],
 history:[t("История сократилась, трасса цела","Shorter history, intact trace"),t("В обоих ходах все события, из которых строится трасса, сохранены полностью. Оба хода и вся сессия готовы к оценке.","All events contributing to the trace in both turns are complete. Both turns and the full session can be scored."),t("В сравнении изменён только флаг TOOL_COMPLETED. Значение $24 оставлено тем же, чтобы изолировать влияние флага.","Only the TOOL_COMPLETED flag changed in this comparison. I kept $24 unchanged to isolate the flag’s effect.")]
}[k]}
function meta(k){
 const a=k.event_type,c=k.content
 let data={
 USER_MESSAGE_RECEIVED:['user','slate',c.text_summary],
 TOOL_STARTING:['tool','blue',c.tool+'("'+(c.args?.item??c.args?.order??'')+'")'],
 TOOL_COMPLETED:['check','green',c.tool+' → '+(c.result?.price||c.result?.status||'')],
 TOOL_ERROR:['warn','red',c.tool+' · '+k.error_message],
 AGENT_RESPONSE:['agent','purple',c.response],INVOCATION_COMPLETED:['end','slate',t('Запуск завершён','Invocation ended')],
 HITL_CONFIRMATION_REQUEST:['pause','orange',t('Ожидание согласия','Waiting for approval')],
 HITL_CONFIRMATION_REQUEST_COMPLETED:['success','green',t('Подтверждено','Approved')],
 LLM_REQUEST:['list','blue',c.history]
 }[a]||['list','slate',JSON.stringify(c)]
 if(c.text_summary?.startsWith('Function response:'))data[2]=t('Ответ на запрос подтверждения','Confirmation response')
 return data
}
function timeline(){
 const ev=C[id].events
 return '<div class="events">'+ev.map((e,i)=>{
 const [ic,color,desc]=meta(e)
 const active=e.event_type==='TOOL_ERROR'?'alert':(e.is_truncated?'clip':'')
 const turn=C[id].v_eval_turn.length>1&&e.invocation_id!==ev[i-1]?.invocation_id?'<div class="turntag">'+t('Ход ','Turn ')+(Number(e.invocation_id[1])+1)+'<code>'+e.invocation_id+'</code></div>':''
 return turn+'<details class="ev '+active+'"><summary><span class="when">'+e.timestamp.slice(14,19)+'</span><span class="node '+color+'">'+icon(ic,16)+'</span><span class="eventtype">'+esc(e.event_type)+(e.is_truncated?'<em>is_truncated</em>':'')+'</span><span class="payload">'+esc(desc)+'</span>'+icon('right',15)+'</summary>'+json(e)+'</details>'
 }).join('')+'</div>'
}
function queries(){return quiz().map(([prompt,values,,field],j)=>'<fieldset><legend>'+prompt+'</legend><div class="choices '+(values.length===4?'four':'')+'">'+values.map((v,k)=>'<label><input type="radio" name="q'+j+'" data-q="'+j+'" value="'+k+'" '+(answers[id]?.[j]===v?'checked':'')+'><span>'+answer(v)+'</span></label>').join('')+'</div></fieldset>').join('')}
function predict(){
 return '<section class="panel prediction"><div class="panelhead"><h2>'+icon('target',21)+t('Ваш прогноз','Your prediction')+'</h2><span class="num" aria-live="polite" id="answered"></span></div><form id="form" autocomplete="off">'+queries()+'<div class="submitwrap"><button class="primary" id="grade" type="submit">'+t('Проверить прогноз','Check prediction')+icon('next',20)+'</button><div class="formnote" role="status" id="hint"></div></div></form></section>'
}
function updateCount(){
 const left=quiz().filter((q,j)=>answers[id]?.[j]===undefined).length
 $('#answered').textContent=(3-left)+' / 3'
 $('#hint').textContent=t('Сверим с результатом ADK Go','Compare with the ADK Go result')
 $('#hint').classList.remove('error')
}
function tools(){
 return '<nav aria-label="'+t('Сценарии','Scenarios')+'"><div class="cases">'+labels().map((label,i)=>'<button class="case" data-case="'+i+'" '+(!finish&&i===n()?'aria-current="page"':'')+'><b class="'+(checked[ids[i][0]]?'complete':'')+'">'+(checked[ids[i][0]]?icon('check',15):pad(i+1))+'</b>'+label+'</button>').join('')+'</div><button class="progress" data-action="summary" title="'+t("Прогресс","Progress")+'">'+icon("chart",17)+t('Пройдено','Completed')+' <strong>'+baseIds.filter(k=>checked[k]).length+' / 3</strong></button></nav>'
}
function hero(){
 const [title,desc]=alt()?controls():topics()
 return '<div class="hero"><div><div class="eyebrow"><i></i>'+ (alt()?t("Контрольный пример","Control case"):t("Сценарий","Scenario"))+' '+pad(n()+1)+' <span>/</span> agentanalytics</div><h1>'+title+'</h1><p>'+desc+'</p></div>'+drawing(n())+'</div>'
}
function tracePanel(){
 const result=checked[id]&&mode==='result'
 return '<section class="panel timeline"><div class="panelhead"><h2>'+icon(result?'chart':'flow',20)+(result?t('Результат ADK','ADK output'):t('Журнал событий','Event log'))+(!result?'<span class="badge">'+C[id].events.length+'</span>':'')+'</h2><div class="inline">'+(checked[id]?'<button class="smallbtn" data-action="view">'+icon(result?'list':'chart',16)+(result?t('Журнал','Log'):t('Метрики','Metrics'))+'</button>':'')+'<button data-action="raw" class="smallbtn">'+icon("code",16)+' JSON</button></div></div>'+
 (result?metrics():'<div class="timelinehead"><span>'+t('Время','Time')+'</span><span>'+t('Событие','Event')+'</span><span>'+t('Данные','Payload')+'</span></div>'+timeline())+'</section>'
}
function val(v){
 if(Array.isArray(v))return v.length?'<code>'+esc(v.join(', '))+'</code>':'<code>[]</code>'
 return typeof v==='boolean'?'<code class="val '+(v?'truth':'falsehood')+'">'+v+'</code>':'<code>'+esc(v)+'</code>'
}
function metrics(){
 const c=C[id],rows=[...c.v_eval_turn,...c.v_eval_session]
 const lines=[
 ['tool_call_count',t('Вызовы','Tool calls')],['tool_error_count',t('Ошибки инструментов','Tool errors')],['has_error',t('Была ошибка','Error flag')],['has_tool_loop',t('Цикл','Tool loop')],['max_consecutive_identical_tool_calls',t('Серия повторов','Longest run')],['has_truncated_content',t('Усечённые данные','Clipped trace')],['eval_ready',t('Готовность к оценке','Ready to score')]]
 return '<div class="tablewrap"><table><thead><tr><th>'+t('Метрика','Metric')+'</th>'+c.v_eval_turn.map((r,i)=>'<th>'+t('Ход ','Turn ')+(i+1)+'<small>i'+r.turn_index+'</small></th>').join('')+'<th>'+t('Сессия','Session')+'</th></tr></thead><tbody>'+
 lines.map(([field,label])=>'<tr><th scope="row">'+label+'<code>'+field+'</code></th>'+rows.map(r=>'<td>'+val(r[field])+'</td>').join('')+'</tr>').join('')+
 '</tbody></table></div><div class="tablebottom"><div>'+t('Инструменты за сессию','Distinct tools in session')+' '+val(c.v_eval_session[0].distinct_tools_used)+'</div><button class="textbtn" data-action="trace">'+icon('flow',16)+t('Из журнала в трассу','From log to trace')+icon('right',15)+'</button></div>'
}
function scorePanel(){
 const [title,desc,nuance]=lesson(), sc=score(id),next=baseIds.findIndex(k=>!checked[k])
 const realNext=next<0?-1:n()<2&&!checked[baseIds[n()+1]]?n()+1:next
 const control=ids[n()][1]
 return '<section class="panel graded"><div class="panelhead"><h2>'+icon('target',20)+t('Ваш прогноз','Your prediction')+'</h2><strong class="points '+(sc===3?'perfect':'')+'">'+sc+' / 3 '+t('верно','correct')+'</strong></div><div class="marking">'+quiz().map(([,,v,field],j)=>{
 const right=answers[id][j]===v
 return '<div class="markrow '+(right?'correct':'miss')+'">'+icon(right?'success':'close',17)+'<code>'+field+'</code><span>'+(right?'<span class="sr">'+t('Верно','Correct')+' </span>':'<span class="sr">'+t('Ваш ответ','Your answer')+' </span><s>'+answer(answers[id][j])+'</s> <span class="sr">'+t('Верный ответ','Correct answer')+' </span>')+answer(v)+'</span></div>'
 }).join('')+'</div><div class="explain"><h3>'+title+'</h3><p>'+desc+'</p><p>'+nuance+'</p><button class="textbtn" data-action="rule">'+[t('Проверить EventAllowlist','Inspect EventAllowlist'),t('Правила подсчёта','Counting rules'),t('Какие события влияют на оценку?','Which events affect scoring?')][n()]+icon('right',15)+'</button></div>'+
 '<div class="resultBtns">'+(checked[control]?'<button class="comparebtn" data-action="compare">'+icon('chart',16)+t('Сравнить оба примера','Compare both cases')+'</button>':'')+'<button class="primary"  data-action="'+(realNext<0?'summary':'next')+'" data-next="'+realNext+'">'+(realNext<0?t('Мои результаты','See results'):t('Следующий сценарий','Next scenario'))+icon('next',19)+'</button>'+
 '<button class="outline" data-action="toggle">'+icon('switch',17)+(alt()?t('К основному примеру','Back to main case'):checked[control]?t('Контрольный пример','View control case'):[t('Убрать TOOL_ERROR','Drop TOOL_ERROR'),t('Вызвать трижды подряд','Try three calls in a row'),t('Сократить только историю','Clip only the history')][n()])+'</button></div></section>'
}
function draw(){
 document.documentElement.lang=en?'en':'ru'
 $('#guide').innerHTML=icon('book')+'<span>'+t('Как пройти','Guide')+'</span>'
 $('#about').innerHTML=icon('data')+'<span>'+t('Данные и код','Data & code')+'</span>'
 for(const [sel,ru,eng] of [['#guide','Как пройти','Guide'],['#about','Данные и код','Data and code'],['#close','Закрыть','Close']])$(sel).setAttribute('aria-label',t(ru,eng))
 $('#close').innerHTML=icon('close',20)
 $('#ru').setAttribute('aria-pressed',!en);$('#en').setAttribute('aria-pressed',en)
 $('#credit').textContent=t('· Независимый практикум','· Independent workshop')
 $('#classroom').textContent=t('Занятие на 45 минут (EN)','45-minute classroom pilot')
 $('#reference').innerHTML=icon('data',14)+' ADK Go · '+revision.slice(0,8)+icon('right',14)
 screen.innerHTML=tools()+(finish?summary():hero()+
 (alt()?'<button class="textbtn return" data-action="toggle">'+icon('back')+t('Основной пример','Main example')+'</button>':'')+
 '<div class="workspace">'+tracePanel()+(checked[id]?scorePanel():predict())+'</div>'+
 '<div class="beneath"><span>'+icon('info',16)+(checked[id]&&mode==='result'?t('В таблице показаны результаты двух представлений ADK Go.','The table shows both ADK Go evaluation views.'):t('Нажмите на событие, чтобы увидеть исходный JSON.','Select an event to see its raw JSON.'))+'</span><span>'+t('Учебные данные','Synthetic events')+' · <code>'+id+'</code></span></div>')
 if(!finish){screen.insertAdjacentHTML('beforeend','<button class="mobProgress textbtn" data-action="summary">'+icon('chart',17)+t('Результаты','Results')+' · '+baseIds.filter(k=>checked[k]).length+' / 3</button>');if(!checked[id])updateCount()}
}
function summary(){
 const total=allIds.filter(k=>checked[k])
 const scoreSum=total.reduce((a,k)=>a+score(k),0),remaining=allIds.filter(k=>!checked[k])
 return '<div class="hero"><div><div class="eyebrow"><i></i>'+t('Результаты','Results')+'</div><h1>'+ (total.length?t('Верных прогнозов — ','Correct predictions · ')+scoreSum+' / '+total.length*3:t('Ваш прогресс','Your progress'))+'</h1><p>'+t('Три основных задания и три дополнительных. Вернитесь к разбору или проверьте, что изменится в парном примере.','Three main cases and three controls. Review your reasoning or try the paired example.')+'</p></div>'+drawing(0)+'</div>'+
 '<div class="summarygrid">'+ids.map(([k,c],i)=>'<section class="panel"><div class="eyebrow">0'+(i+1)+'</div><h2>'+labels()[i]+'</h2><p>'+[t('Ошибка и возможность оценить диалог могут сосуществовать.','An error and a scoreable session can coexist.'),t('У хода и сессии разные правила готовности к оценке.','Turns and sessions have different readiness rules.'),t('Важно, какое именно событие было усечено.','Which event was truncated matters.')].map((s,j)=>checked[k]?s:[t('Разберите два поиска цены.','Inspect two price lookups.'),t('Восстановите границу двух ходов.','Examine the two turns.'),t('Сравните две пометки в журнале.','Compare two flags in the log.')][j])[i]+'</p>'+
 [k,c].map((v,j)=>'<button class="summaryitem" data-go="'+v+'" '+(j&&!checked[k]?'disabled':'')+'><span>'+(j?t('Контроль','Control'):t('Основное','Main'))+'</span><b>'+(checked[v]?score(v)+' / 3':j&&!checked[k]?t('После первого','After main'):t('Начать','Start'))+icon('right',16)+'</b></button>').join('')+'</section>').join('')+'</div><div class="actions">'+(remaining.length?'<button class="primary" data-go="'+remaining[0]+'">'+t('Продолжить','Continue')+icon('next')+'</button>':'')+(total.length?'<button class="outline" data-action="export">'+icon('download')+t('Скачать результаты','Save results')+'</button><button class="textbtn" data-action="reset">'+icon('reset')+t('Начать заново','Start over')+'</button>':'')+'</div>'
}
function modal(title,body){
 lastFocus=document.activeElement
 $('#modalTitle').textContent=title;$('#content').innerHTML=body
 $('#popup').showModal();$('#content').scrollTop=0;$('#close').focus()
}
function guide(){
 modal(t('Как пройти практикум','Workshop guide'),'<div class="prose">'+
 '<h3>01 · '+t('Прочитайте журнал','Read the log')+'</h3><p>'+t('Каждая строка — событие в работе учебного агента магазина. Нажмите на строку, чтобы открыть поля события. Время отсчитывается от начала сессии в минутах и секундах.','Each row records one event from a simulated shop agent. Select it for the payload. Time is shown as minutes and seconds from the start of the session.')+'</p>'+
 '<h3>02 · '+t('Сделайте прогноз','Make a prediction')+'</h3><p>'+t('Ход — один запуск агента. Сессия может объединять несколько ходов. Решите, какие счётчики изменятся и достаточно ли данных для оценки. Готовность к оценке ничего не говорит о качестве ответа.','A turn represents one invocation. A session can contain several turns. Predict the metrics and whether there is enough evidence to score the interaction. Eligibility says nothing about the quality of an answer.')+'</p>'+
 '<h3>03 · '+t('Сверьте прогноз','Check the evidence')+'</h3><p>'+t('В таблице каждый ход взят из v_eval_turn, а сессия — из v_eval_session. Откройте собранную трассу, чтобы сверить порядок событий. В контрольном примере попробуйте другие входные данные.','Each turn comes from v_eval_turn and the session from v_eval_session. Inspect the reconstructed trace and try a control with different input.')+'</p><p>'+t('По три вопроса на сценарий. Дополнительные задания доступны после каждого разбора. Прогресс хранится в этой вкладке до перезагрузки.','Three questions per case. Each review unlocks a control. Progress lasts until you reload this tab.')+'</p></div>')
}
function about(){
 const ref=src+'blob/'+revision+'/plugin/agentanalytics/'
 modal(t('Данные и код','Data & code'),'<div class="prose"><h3>'+t('Откуда берутся ответы','Where the answers come from')+'</h3><p>'+t('Я собрал шесть синтетических сессий и проверил их на SQL, который генерирует Config.EvalViewDefinitions(). Для запуска использовал адаптер SQLite из тестов ADK Go. В браузере открывается сохранённый результат. Доступ к BigQuery и ключи API не нужны.','I ran six synthetic sessions through SQL generated by Config.EvalViewDefinitions() using the SQLite adapter from the ADK Go tests. This page reads the captured results offline. You need no BigQuery access or API keys.')+'</p><p>'+t('Версия зафиксирована по коммиту. Исходный GoogleSQL рассчитан на BigQuery. Для SQLite нужен адаптер. В выгрузке сохранены явно выбранные колонки.','The revision is pinned by commit. The original GoogleSQL targets BigQuery and needs an adapter for SQLite. The export selects explicit columns.')+'</p>'+
 (location.protocol.startsWith('http')?'<div class="downloads"><a class="outline" download href="./Trace-Lab.ipynb">'+icon('download')+' Jupyter · EN</a><a class="outline" download href="./Trace-Lab.zip">'+icon('download')+t('Весь практикум · ZIP','Workshop · ZIP')+'</a></div>':'')+'<button class="outline" data-action="dataset">'+icon('download')+t('Журналы и результаты · JSON','Events and outputs · JSON')+'</button><h3>ADK Go · '+revision.slice(0,8)+'</h3><div class="sources">'+
 link('https://github.com/jabrailkhalil/adk-trace-lab',t('Код практикума','Lab source'))+link(ref+'views.go','views.go')+link(ref+'views_test.go#L6052','views_test.go')+link(ci,t('Проверка SQL','SQL test run'))+link(src+'issues/2385#issuecomment-8240395069',t('Комментарий Haiyuan','Haiyuan’s notes'))+
 pr.map((p,i)=>link(src+'pull/'+p,'#'+p+' · '+labels()[i])).join('')+'</div><p>'+t('Независимая работа','Independent workshop')+' · '+link('https://github.com/jabrailkhalil','Jabrail (Dzhabrail) Khalilov')+'</p><p>'+
 link('https://github.com/jabrailkhalil/adk-trace-lab/blob/v0.1.2/CITATION.cff',t('Как сослаться на практикум','Cite this workshop'))+'</p></div>')
}
function rule(){
 const snippets=[
 '<p>'+t('При CreateEvalViews = true удаление TOOL_ERROR из этого списка не даст создать представления. Сравните результаты проверки двух конфигураций в Go.','With CreateEvalViews enabled, removing TOOL_ERROR from this list prevents view creation. Compare the two Go validation results.')+'</p><label class="allow"><input id="include" type="checkbox" checked> '+t('Включить TOOL_ERROR','Include TOOL_ERROR')+'</label><div id="verdict" role="status"></div>',
 '<p>'+t('Эти четыре точных имени исключены из подсчёта вызовов, ошибок инструментов, уникальных инструментов и поиска циклов. Похожие имена с суффиксом считаются обычными инструментами.','These four exact names are excluded from counts, tool errors, distinct tools and loop detection. Similar names with a suffix are ordinary tools.')+'</p>'+json(['adk_request_confirmation','adk_request_credential','adk_request_input','transfer_to_agent'])+'<p>'+t('HITL_*_REQUEST разрывает серию одинаковых вызовов. Запрос и его завершение остаются в trace. Для продолжения нужен ответ функции в следующем запуске. В журнале это USER_MESSAGE_RECEIVED с пометкой Function response.','A HITL_*_REQUEST breaks a run of identical calls. The request and its completion remain in the trace. To resume the session, the next invocation needs a function response. Look for USER_MESSAGE_RECEIVED with a Function response marker.')+'</p>',
 '<p>'+t('В обоих примерах история LLM_REQUEST сокращена. Эта строка не участвует в восстановлении событий диалога. У TOOL_COMPLETED есть содержимое для трассы. Мы меняем только его флаг, чтобы увидеть разницу при одинаковой цене.','Both cases clip LLM_REQUEST history. That row does not contribute a trace event. The TOOL_COMPLETED result does. Only its flag changes, so the displayed price stays the same.')+'</p>'+json(['truncated','history'].map(k=>({session:k,flags:C[k].events.filter(e=>e.is_truncated).map(e=>e.event_type),...(checked[k]?{turns:C[k].v_eval_turn.map(r=>r.eval_ready),session_ready:C[k].v_eval_session[0].eval_ready}:{})})))
 ]
 modal(t('Проверка правила','Inspect the rule'),'<div class="prose">'+snippets[n()]+link(src+'pull/'+pr[n()],'ADK Go #'+pr[n()])+'</div>')
 if(n()===0){
 const redraw=()=>{const v=DATA.allowlist[$('#include').checked?'complete':'missing_tool_error'];$('#verdict').innerHTML='<p class="'+(v.accepted?'correct':'miss')+'">'+(v.accepted?t('Конфигурация принята','Configuration accepted'):t('Конфигурация отклонена','Configuration rejected'))+'</p>'+json(v)}
 $('#include').onchange=redraw;redraw()
 }
}
function comparePair(){
 const [a,b]=ids[n()],c=[C[a],C[b]]
 const titles=[[t("Весь журнал","Complete log"),t("Без ошибки","Missing row")],[t("Пауза","Pause"),t("Повтор","Loop")],[t("Два флага","Two flags"),t("История","History")]][n()]
 const lines=[
  [t("Строк в журнале","Raw events"),v=>v.events.length],
  ["tool_call_count",v=>v.v_eval_session[0].tool_call_count],
  ["tool_error_count",v=>v.v_eval_session[0].tool_error_count],
  ["has_error",v=>v.v_eval_session[0].has_error],
  ["has_tool_loop",v=>v.v_eval_session[0].has_tool_loop],
  ["has_truncated_content",v=>v.v_eval_session[0].has_truncated_content],
  [t("Готовность ходов","Eligible turns"),v=>v.v_eval_turn.map(r=>String(r.eval_ready)).join(' / ')],
  [t("Готовность сессии","Eligible session"),v=>v.v_eval_session[0].eval_ready]
 ]
 const explain=[t('Даже если вы потеряете запись о сбое, две попытки останутся. Исчезнет причина повтора.','Dropping the failure leaves both attempts but removes the reason to retry.'),t('Это разные сценарии. В одном человек подтвердил действие, в другом агент трижды подряд проверил заказ.','These are different scenarios. One includes a human approval. The other has three consecutive checks.'),t('Меняется только флаг результата инструмента. Этот флаг влияет и на первый ход, и на сессию целиком.','Only the flag on the tool result changes. It affects both the first turn and the entire session.')][n()]
 modal(t('Сравнение примеров','Compare cases'),'<div class="prose"><p>'+explain+'</p><table class="compare"><thead><tr><th>'+t("Метрика","Metric")+'</th><th>'+titles[0]+'</th><th>'+titles[1]+'</th></tr></thead><tbody>'+lines.map(([k,f])=>{
  const vv=c.map(f)
  return '<tr class="'+(vv[0]!==vv[1]?'changed':'')+'"><th>'+k+'</th><td>'+val(vv[0])+'</td><td>'+val(vv[1])+'</td></tr>'
 }).join('')+'</tbody></table><p class="legend">'+t("Выделены строки с разными значениями.","Highlighted rows have different values.")+'</p></div>')
}
function showTrace(){
 const c=C[id]
 const sessions=c.v_eval_session[0].trace.turns
 // Match only within these fixtures. Never join real production events by time alone.
 const html=sessions.map(r=>{
  const events=c.events.filter(e=>e.invocation_id===r.turn_id)
  return '<h3>'+t('Ход ','Turn ')+(r.turn_index+1)+' · '+esc(r.turn_id)+'</h3>'+
  events.map(e=>{
   const hit=r.events.find(v=>v.event_time===e.timestamp)
   const chosen=hit?.content.parts[0],kind=chosen?Object.keys(chosen)[0]:'',v=chosen?.[kind],f=kind==='text'?v:v?.name,d=v?.response||v?.args
   const dest=hit?'<span class="tracefield"><b>'+esc(kind)+'</b> · '+esc(hit.content.role)+'</span>':'<span class="tracefield muted">'+t('Нет в трассе','Omitted')+'</span>'
   const detail=hit?'<strong>'+esc(f)+(d?' '+esc(JSON.stringify(d)):'')+'</strong>':''
   return '<details class="part '+(hit?'':'omitted')+'"><summary><code>'+e.timestamp.slice(14,19)+'</code><span class="from">'+esc(e.event_type)+'</span>'+icon('next',16)+dest+icon('down',15)+detail+'</summary><div class="partjson"><div><b>'+t('Вход','Input')+'</b>'+json(e)+'</div><div><b>'+t('Трасса','Trace')+'</b>'+json(hit||null)+'</div></div></details>'
  }).join('')
 }).join('')
 const count=sessions.reduce((s,r)=>s+r.events.length,0)
 modal(t('Из журнала в трассу','From log to trace'),'<div class="prose"><p><b>'+count+' / '+c.events.length+'</b> · '+t('Столько событий из журнала видно в трассе сессии. Нажмите на строку, чтобы сравнить вход с результатом.','Raw events represented in the session trace. Select a row to compare the input and output.')+'</p><label class="allow"><input id="retained" type="checkbox"> '+t('Только события в трассе','Only events in the trace')+'</label>'+html+'<p class="legend">'+t('Для этих учебных данных я сопоставил строки по запуску и уникальному времени. Роль взята из content.role. Отсутствующие здесь события всё ещё могут влиять на метрики.','I matched these synthetic events by invocation and unique time. Roles come from content.role. Omitted events can still affect metrics.')+'</p></div>')
 $('#retained').onchange=()=>$$('.omitted').forEach(r=>r.hidden=$('#retained').checked)
}
function download(obj,name){
 const a=document.createElement('a'),blob=new Blob([JSON.stringify(obj,null,2)+'\n'],{type:'application/json'})
 a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
}
function focusTitle(){const title=$('h1');title.tabIndex=-1;title.focus({preventScroll:true});window.scrollTo(0,0)}
// Share only the exercise and language. A new visitor starts with a blank prediction.
function updateLink(){
 if(!['http:','https:'].includes(location.protocol))return
 const query=new URLSearchParams()
 if(!en)query.set('lang','ru')
 if(n()!==0)query.set('case',baseIds[n()])
 history.replaceState(null,'',location.pathname+(query.size?'?'+query:''))
}
function openCase(k){
 if(!allIds.includes(k))return
 id=k;finish=false;mode=checked[id]?'result':'events';updateLink();draw();focusTitle()
}
function handle(e){
 const b=e.target.closest('button')
 if(!b)return
 const a=b.dataset.action
 if(b.dataset.case!==undefined)return openCase(baseIds[Number(b.dataset.case)])
 if(b.dataset.go)return openCase(b.dataset.go)
 if(b.id==='ru'||b.id==='en'){en=b.id==='en';updateLink();draw();return}
 if(b.id==='guide')return guide()
 if(b.id==='about'||b.id==='reference')return about()
 if(b.id==='close')return $('#popup').close()
 if(a==='raw'){
 const result=checked[id]&&mode==='result',c=C[id]
 const data=result?{v_eval_turn:c.v_eval_turn,v_eval_session:c.v_eval_session}:c.events
 return modal(result?t('Оба представления','Both views'):t('Исходный журнал','Source events'),'<div class="rowtools"><button class="outline" data-action="save">'+icon('download')+t('Скачать JSON','Save JSON')+'</button></div>'+json(data))
 }
 if(a==='save'){
 const c=C[id],res=checked[id]&&mode==='result'
 return download(res?{v_eval_turn:c.v_eval_turn,v_eval_session:c.v_eval_session}:c.events,id+(res?'-views':'-events')+'.json')
 }
 if(a==='view'){mode=mode==='result'?'events':'result';$('.timeline').outerHTML=tracePanel();$('[data-action=view]').focus({preventScroll:true});$('.beneath > span:first-child').innerHTML=icon('info',16)+(mode==='result'?t('Результаты двух представлений ADK Go.','Results of both ADK Go views.'):t('Нажмите на событие, чтобы увидеть исходный JSON.','Select an event to see its raw JSON.'));return}
 if(a==='compare')return comparePair()
 if(a==='trace')return showTrace()
 if(a==='rule')return rule()
 if(a==='toggle')return openCase(ids[n()][+!alt()])
 if(a==='next')return openCase(baseIds[Number(b.dataset.next)])
 if(a==='summary'){finish=true;draw();focusTitle();return}
 if(a==='dataset')return download(DATA,'adk-go-traces.json')
 if(a==='export')return download({commit:revision,attempts:allIds.filter(k=>checked[k]).map(k=>({case:k,score:score(k),questions:quiz(k).map((q,i)=>({field:q[3],choice:answers[k][i],expected:q[2]}))}))},'trace-lab-results.json')
 if(a==='reset')return modal(t('Начать заново?','Start over?'),'<p>'+t('Все ваши прогнозы в этой вкладке будут удалены.','This clears all predictions in this tab.')+'</p><button class="primary" data-action="confirm">'+t('Сбросить результаты','Clear results')+'</button>')
 if(a==='confirm'){$('#popup').close();checked={};answers={};openCase('retry')}
}
document.addEventListener('click',handle)
$('#popup').addEventListener('click',e=>{if(e.target===$('#popup')){const b=$('#popup').getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)$('#popup').close()}})
$('#popup').onclose=()=>{if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true})}
screen.addEventListener('change',e=>{
 if(e.target.type!=='radio')return
 const i=Number(e.target.dataset.q)
 answers[id]??={};answers[id][i]=quiz()[i][1][Number(e.target.value)]
 updateCount()
})
screen.addEventListener('submit',e=>{
 e.preventDefault()
 const pending=quiz().findIndex((q,j)=>answers[id]?.[j]===undefined)
 if(pending>=0){$('#hint').textContent=t('Выберите ответ на каждый вопрос','Choose one answer for each question');$('#hint').classList.add('error');$('input[name=q'+pending+']').focus();return}
 checked[id]=true;mode='result';draw()
 const area=$('.workspace')
 if(area.getBoundingClientRect().top<0 || window.innerWidth<=800)area.scrollIntoView({block:'start'})
 const title=$('.timeline h2');title.tabIndex=-1;title.focus({preventScroll:true})
})
draw()
