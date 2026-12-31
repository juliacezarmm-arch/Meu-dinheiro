/* Recorrências: cadastro separado do movimento efetivo. Sem popups nativos. */
function proximaDataRecorrente(inicio,frequencia,indice,diaDoMes=null){
  const d=new Date(inicio+'T12:00:00');
  if(frequencia==='semanal')d.setDate(d.getDate()+7*indice);
  else if(frequencia==='mensal'){
    const mes=new Date(d.getFullYear(),d.getMonth()+indice,1,12);
    const dia=Number.isInteger(diaDoMes)&&diaDoMes>=1&&diaDoMes<=31?diaDoMes:d.getDate();
    d.setFullYear(mes.getFullYear(),mes.getMonth(),Math.min(dia,new Date(mes.getFullYear(),mes.getMonth()+1,0).getDate()));
  }else if(frequencia==='anual'){
    const ano=d.getFullYear()+indice;
    d.setFullYear(ano,d.getMonth(),Math.min(d.getDate(),new Date(ano,d.getMonth()+1,0).getDate()));
  }else throw Error('Frequência inválida');
  return isoDate(d.getFullYear(),d.getMonth(),d.getDate());
}
// Dia do mês é uma regra mensal tanto para a conta quanto para o cartão.
function proximaCobrancaMensal(referencia,dia){
  if(!dataISOValida(referencia)||!Number.isInteger(dia)||dia<1||dia>31)throw Error('Dia da cobrança inválido');
  const base=new Date(referencia+'T12:00:00');
  const candidata=isoDate(base.getFullYear(),base.getMonth(),Math.min(dia,new Date(base.getFullYear(),base.getMonth()+1,0).getDate()));
  if(candidata>=referencia)return candidata;
  const mes=new Date(base.getFullYear(),base.getMonth()+1,1,12);
  return isoDate(mes.getFullYear(),mes.getMonth(),Math.min(dia,new Date(mes.getFullYear(),mes.getMonth()+1,0).getDate()));
}
function datasRecorrentes(r,ate){
  if(!r||!dataISOValida(r.inicio)||!dataISOValida(ate))return [];
  const saida=[];
  for(let i=0;i<1200;i++){
    const data=proximaDataRecorrente(r.inicio,r.frequencia,i,r.frequencia==='mensal'?r.diaCobranca:null);
    if(data>ate||r.fim&&data>=r.fim)break;
    if(data>=String(r.vigenteDesde||r.inicio))saida.push(data);
  }
  return saida;
}
if(typeof module!=='undefined'&&module.exports)module.exports={proximaDataRecorrente,proximaCobrancaMensal,datasRecorrentes};

if(typeof document!=='undefined'){
(function(){
'use strict';
S.recorrentes=Array.isArray(S.recorrentes)?S.recorrentes:[];
S.recorrenciaIgnoradas=Array.isArray(S.recorrenciaIgnoradas)?S.recorrenciaIgnoradas:[];
let editingRecId=null;
let editingRecMode="conta";
let editingRecReactivation=false;
let editingRecPriceUpdate=false;
const style=document.createElement('style');
style.textContent=`.rec-area{background:#171716;border:1px solid #3a3934;border-radius:14px;padding:14px;margin:0 0 17px}.rec-top{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}.rec-top strong{font-size:15px}.rec-top p,.rec-caption{font-size:12px;color:#c5c3ba;line-height:1.5;margin:6px 0 10px}.rec-button{background:#242423;border:1px solid #5b625b;color:#d9f7ea;border-radius:9px;padding:9px 12px;cursor:pointer;font-size:12px;font-weight:750}.rec-button.primary{background:#1D9E75;color:#fff;border-color:#1D9E75}.rec-button.danger{color:#ffc1bc}.rec-button.delete{color:#ffc1bc;border-color:#76433f}.rec-form{margin:13px 0;padding:13px;border:1px solid #3a3934;border-radius:11px;background:#111110}.rec-form[hidden]{display:none}.rec-form label{display:flex;flex-direction:column;gap:5px;font-size:12px;color:#c5c3ba}.rec-form .row{margin-bottom:10px}.rec-actions{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin-top:12px}.rec-list{display:flex;flex-direction:column;gap:9px}.rec-list-section-title{font-size:11px;font-weight:800;color:#9FE1CB;text-transform:uppercase;letter-spacing:.04em;margin:3px 2px 0}.rec-list-section-title.inactive{color:#d5bca8;margin-top:8px}.rec-item{background:#0f0f0e;border:1px solid #363631;border-radius:11px;padding:12px}.rec-item-head{display:flex;gap:8px;align-items:center;justify-content:space-between}.rec-item-name{font-size:14px;font-weight:750;overflow-wrap:anywhere}.rec-tag{font-size:11px;border-radius:100px;padding:3px 8px;background:#19352a;color:#a0eed0;white-space:nowrap}.rec-tag.inactive{background:#35302b;color:#e6c9b3}.rec-item-sub{font-size:12px;color:#c5c3ba;line-height:1.55;margin-top:6px}.rec-shortcut{display:flex;gap:9px;align-items:center;justify-content:space-between;padding:10px 12px;margin:8px 0;background:#171716;border:1px solid #3a3934;border-radius:10px}.rec-shortcut span{font-size:12px;color:#c5c3ba}.rec-predictions{background:#171716;border:1px solid #3a3934;border-radius:10px;padding:11px;margin:10px 0;font-size:12px}.rec-predictions strong{display:block;color:#9FE1CB;margin-bottom:5px}.rec-prediction{display:flex;justify-content:space-between;gap:12px;padding:5px 0;border-top:1px solid #2b2b28}.rec-prediction small{color:#c5c3ba}.rec-card-prediction{font-size:12px;color:#c5c3ba;padding:5px 0}.rec-form input,.rec-form select{width:100%}
#rec-confirm{
  appearance:none;-webkit-appearance:none;width:18px!important;height:18px;min-width:18px;
  margin:0;padding:0;border:1px solid #6a6a62;border-radius:4px;background:#242423!important;
  box-shadow:none!important;display:inline-grid;place-items:center;cursor:pointer;flex:none
}
#rec-confirm:hover{border-color:#9FE1CB}
#rec-confirm:checked{background:#1D9E75!important;border-color:#1D9E75}
#rec-confirm:checked::after{content:"✓";color:#fff;font-size:13px;font-weight:900;line-height:1}
#rec-confirm:focus-visible{outline:2px solid #9FE1CB;outline-offset:2px}
#rec-confirm-row label{cursor:pointer;user-select:none}#rec-card-toggle{width:100%;display:flex;justify-content:space-between;align-items:center;gap:10px;background:transparent;border:0;color:#f5f5f2;padding:0;text-align:left;font-size:15px;font-weight:750;cursor:pointer}#rec-card-toggle span{font-size:20px;color:#9FE1CB;line-height:1}#rec-card-body[hidden]{display:none!important}#rec-toggle{width:100%;display:flex;justify-content:space-between;align-items:center;gap:10px;background:transparent;border:0;color:#f5f5f2;padding:0;text-align:left;font-size:15px;font-weight:750;cursor:pointer}#rec-toggle span{font-size:20px;color:#9FE1CB;line-height:1}#rec-body[hidden]{display:none!important}.rec-item-bottom{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:7px}.rec-item-date{font-size:12px;color:#c5c3ba;line-height:1.45;flex:1 1 225px}.rec-inline-actions{display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin:0}.rec-inline-actions .rec-button{padding:6px 8px;font-size:11px;white-space:nowrap}.rec-form [hidden]{display:none!important}#rec-account-mode-row[hidden]{display:none!important}@media(max-width:520px){.rec-form .row2{grid-template-columns:1fr}.rec-shortcut{align-items:flex-start;flex-direction:column}}`;
style.textContent+=`#rec-card-list{gap:6px}#rec-card-list .rec-item{padding:8px 10px}#rec-card-list .rec-item-head{gap:7px;flex-wrap:wrap}#rec-card-list .rec-item-head .rec-inline-actions{margin-left:auto}#rec-card-list .rec-item-sub{margin-top:4px;font-size:11px;line-height:1.4}#rec-card-list .rec-item-date-inline{color:#c5c3ba}#rec-card-list .rec-inline-actions .rec-button{font-size:10px;padding:4px 6px}#rec-card-open{margin:8px 0}#rec-card-list .rec-item-name{min-width:0}@media(max-width:520px){#rec-card-list .rec-item-head{row-gap:5px}#rec-card-list .rec-item-head .rec-inline-actions{margin-left:0}}`;
// Extrato: mesma densidade e disposicao de linhas que a lista do Cartao.
style.textContent+=`#rec-list{gap:6px}#rec-list .rec-item{padding:8px 10px}#rec-list .rec-item-head{gap:7px;flex-wrap:wrap}#rec-list .rec-item-head .rec-inline-actions{margin-left:auto}#rec-list .rec-item-sub{margin-top:4px;font-size:11px;line-height:1.4}#rec-list .rec-item-date-inline{color:#c5c3ba}#rec-list .rec-inline-actions .rec-button{font-size:10px;padding:4px 6px}#rec-list .rec-item-name{min-width:0}@media(max-width:520px){#rec-list .rec-item-head{row-gap:5px}#rec-list .rec-item-head .rec-inline-actions{margin-left:0}}`;
document.head.appendChild(style);
const section=document.createElement('section');section.id='recorrentes-area';section.className='rec-area';
section.innerHTML=`<div class="rec-top"><button type="button" id="rec-toggle" aria-expanded="true" aria-controls="rec-body">Registros recorrentes <span id="rec-toggle-symbol" aria-hidden="true">−</span></button></div>
<div id="rec-body"><p class="rec-caption">Cadastre valores previsíveis como salário, débito automático, Pix ou transferência. Você pode atualizar o valor quando houver reajuste; lançamentos anteriores permanecem.</p><button type="button" class="rec-button primary" id="rec-open">+ Novo registro</button>
<form class="rec-form" id="rec-form" hidden novalidate><strong id="rec-form-title">Novo registro recorrente</strong>
<div class="row row2" style="margin-top:12px"><label>Descrição<input id="rec-name" type="text" maxlength="75" placeholder="Ex.: Office, salário, academia" required></label><label>Valor (R$)<input id="rec-value" type="number" min="0.01" step="0.01" required placeholder="60,00"></label></div>
<div class="row row2" id="rec-account-mode-row"><label>Tipo<select id="rec-type"><option value="saida">Despesa</option><option value="entrada">Entrada / salário</option></select></label><label>Forma de movimentação<select id="rec-method"><option value="debito_automatico">Débito automático</option><option value="debito">Débito</option><option value="boleto">Boleto</option><option value="pix">Pix</option><option value="transferencia">Transferência</option></select></label></div>
<div class="rec-caption" id="rec-confirm-row" hidden><label style="display:flex;flex-direction:row;align-items:center;gap:8px;color:#f5f5f2"><input id="rec-confirm" type="checkbox" style="width:auto"> Exigir confirmação para considerar pago</label><span id="rec-confirm-note"></span></div>
<div class="row row1" id="rec-card-row" hidden><label>Cartão de crédito<select id="rec-card"><option value="">Selecione o cartão</option></select></label></div>
<div class="row row2"><label>Categoria<select id="rec-category"></select></label><label>Subcategoria<select id="rec-subcategory"></select></label></div>
<div class="row row2"><label>Frequência<select id="rec-frequency"><option value="mensal">Mensal</option><option value="semanal">Semanal</option><option value="anual">Anual</option></select></label><label id="rec-date-label">Data da próxima cobrança<input id="rec-start" type="date" required></label><label id="rec-day-label" hidden>Dia da cobrança<input id="rec-day" type="number" min="1" max="31" step="1" inputmode="numeric" placeholder="10" aria-describedby="rec-guidance"></label></div>

<p class="rec-caption" id="rec-guidance">Informe o dia da cobrança ou do recebimento. A movimentação é programada a partir de hoje. Confira se o pagamento ou recebimento realmente ocorreu.</p>
<div class="rec-actions"><button type="submit" class="rec-button primary" id="rec-submit">Salvar recorrência</button><button type="button" class="rec-button" id="rec-close">Cancelar edição</button></div></form>
<div class="rec-list" id="rec-list"></div></div>`;
const anchor=document.querySelector('#page-extrato .add-form');
const extratoToggle=anchor.previousElementSibling;
if(!extratoToggle||!extratoToggle.classList.contains('form-toggle'))throw Error('Botao Adicionar no extrato ausente');
anchor.parentNode.insertBefore(section,anchor);
const saldoPanel=document.getElementById('saldo-setup');
const controls=document.createElement('div');
controls.id='extrato-action-buttons';
controls.setAttribute('role','group');
controls.setAttribute('aria-label','Comandos do Extrato');
saldoPanel.parentNode.insertBefore(controls,saldoPanel);
controls.append(extratoToggle,section.querySelector('#rec-toggle'));
const extratoMonthSwitch=document.querySelector('#page-extrato .month-switch');
if(extratoMonthSwitch)controls.appendChild(extratoMonthSwitch);
section.querySelector('.rec-top').remove();
saldoPanel.hidden=true;
section.hidden=true;
const cardSection=document.createElement('section');cardSection.id='rec-cartao-area';cardSection.className='rec-area';
cardSection.innerHTML='<div class="rec-top"><button type="button" id="rec-card-toggle" aria-expanded="true" aria-controls="rec-card-body">Recorrentes <span id="rec-card-toggle-symbol" aria-hidden="true">−</span></button></div><div id="rec-card-body"><button type="button" class="rec-button primary" id="rec-card-open">+ Nova recorrência</button><div class="rec-list" id="rec-card-list"></div></div>';
const cardAnchor=document.querySelector('#page-cartao .section-title:nth-of-type(2)')||document.querySelector('#page-cartao #cc-card').closest('.add-form');cardAnchor.parentNode.insertBefore(cardSection,cardAnchor);
const cardControls=document.getElementById('cartao-action-buttons');
const registerToggle=document.querySelector('[data-floating-target="card-register-form"]');
const purchaseToggle=document.querySelector('[data-floating-target="card-purchase-form"]');
if(cardControls){
  if(registerToggle)cardControls.appendChild(registerToggle);
  if(purchaseToggle)cardControls.appendChild(purchaseToggle);
  cardControls.appendChild(cardSection.querySelector('#rec-card-toggle'));
  const cardMonthSwitch=document.querySelector('#page-cartao .month-switch');
  if(cardMonthSwitch)cardControls.appendChild(cardMonthSwitch);
  cardSection.querySelector('.rec-top').remove();
  cardSection.hidden=true;
}
const $=id=>document.getElementById(id);
const cardRow=$('rec-card-row');
const cardSelect=$('rec-card');
cardRow.hidden=true;cardRow.remove();
function placeCardRow(){
  if(editingRecMode==='cartao'){
    $('rec-form').insertBefore(cardRow,$('rec-category').closest('.row'));
    cardRow.hidden=false;cardRow.style.removeProperty('display');
  }else{cardRow.hidden=true;cardRow.remove();}
}
const datePlusOne=v=>{const d=new Date(v+'T12:00:00');d.setDate(d.getDate()+1);return isoDate(d.getFullYear(),d.getMonth(),d.getDate());};
const displayDate=v=>v?v.slice(8,10)+'/'+v.slice(5,7)+'/'+v.slice(0,4):'';
const kindLabel={debito_automatico:'Débito automático',debito:'Débito',boleto:'Boleto',pix:'Pix',transferencia:'Transferência',cartao:'Cartão de crédito',recebimento:'Conta / salário'};
function exigeConfirmacao(r){
 return !!(r&&r.tipo==='saida'&&(r.metodo==='boleto'||(['pix','transferencia'].includes(r.metodo)&&r.exigirConfirmacao===true)));
}
function key(r,data){return String(r.id)+'|'+data;}
function originalJaRegistrado(r,data){
 const list=r.metodo==='cartao'?S.cartao:S.extrato;
 return list.some(x=>String(x.recorrenciaId)===String(r.id)&&x.recorrenciaData===data||(!x.recorrenciaId&&x.data===data&&Number(x.val)===Number(r.valor)&&String(x.desc||'').trim().toLowerCase()===r.nome.trim().toLowerCase()&&(r.metodo!=='cartao'||String(x.cardId)===String(r.cartaoId))));
}
function primeiraMensalDesde(data,dia){
 if(!dataISOValida(data)||!Number.isInteger(Number(dia))||Number(dia)<1||Number(dia)>31)return null;
 return proximaCobrancaMensal(data,Number(dia));
}
function inicioCicloDaPrimeiraFatura(controle,card){
 if(!dataISOValida(controle)||!card)return null;
 const base=new Date(controle+'T12:00:00');
 const dia=Math.max(1,Math.min(31,Number(card.dueDay)||10));
 const deslocaMes=base.getDate()<dia?-1:0;
 const mes=new Date(base.getFullYear(),base.getMonth()+deslocaMes,1,12);
 const ultimo=new Date(mes.getFullYear(),mes.getMonth()+1,0).getDate();
 return isoDate(mes.getFullYear(),mes.getMonth(),Math.min(dia,ultimo));
}
function mesDaFaturaRecorrente(r,data){
 const card=S.cartoes.find(c=>String(c.id)===String(r.cartaoId));if(!card||!dataISOValida(data))return null;
 const d=dueDateFor(new Date(data+'T12:00:00'),card.dueDay,0,card.closeDay);
 return monthKey(d.getFullYear(),d.getMonth());
}
function migrarCicloRecorrentesCartao(){
 if(!saldoInicialValido(S.saldoInicial)||!Array.isArray(S.recorrentes))return false;
 let changed=false;
 const controle=S.saldoInicial.data;
 const atualDate=new Date(today()+'T12:00:00');
 const faturaAtual=monthKey(atualDate.getFullYear(),atualDate.getMonth());
 for(const rec of S.recorrentes){
  if(rec.excluida||rec.metodo!=='cartao'||rec.frequencia!=='mensal')continue;
  if(rec.cicloFaturaV3!==true){
   const card=S.cartoes.find(c=>String(c.id)===String(rec.cartaoId));
   if(card&&!rec.vigenteDesde){
    const inicioCiclo=inicioCicloDaPrimeiraFatura(controle,card);
    const primeiro=inicioCiclo?primeiraMensalDesde(inicioCiclo,rec.diaCobranca):null;
    if(primeiro&&primeiro<rec.inicio){
     rec.inicio=primeiro;
     rec.vigenteDesde=primeiro;
     changed=true;
    }
   }
   rec.cicloFaturaV3=true;
   changed=true;
  }
  if(rec.cicloFaturaV2!==true){
   const primeiro=primeiraMensalDesde(controle,rec.diaCobranca);
   if(primeiro&&primeiro<rec.inicio){
    rec.inicio=primeiro;
    if(!rec.vigenteDesde)rec.vigenteDesde=controle;
    changed=true;
   }
   rec.cicloFaturaV2=true;
   changed=true;
  }
  const prefix=String(rec.id)+'|';
  const antes=S.recorrenciaIgnoradas.length;
  S.recorrenciaIgnoradas=S.recorrenciaIgnoradas.filter(item=>{
   if(!item.startsWith(prefix))return true;
   const data=item.slice(prefix.length);
   if(!dataISOValida(data)||data>today())return true;
   return mesDaFaturaRecorrente(rec,data)!==faturaAtual;
  });
  if(S.recorrenciaIgnoradas.length!==antes)changed=true;
 }
 return changed;
}
function valorRecorrenteNaData(r,data){
 const base=Number(r&&r.valor||0);
 if(!r||!dataISOValida(data)||!Array.isArray(r.valorHistorico)||!r.valorHistorico.length)return base;
 const vigente=r.valorHistorico
  .filter(x=>x&&dataISOValida(x.desde)&&x.desde<=data&&valorMonetarioValido(Number(x.valor))&&Number(x.valor)>0)
  .sort((a,b)=>a.desde.localeCompare(b.desde))
  .slice(-1)[0];
 return vigente?Number(vigente.valor):base;
}
function ocorrencias(r,ate){return datasRecorrentes(r,ate).filter(data=>!S.recorrenciaIgnoradas.includes(key(r,data)));}
function cardOptions(){
 const sel=cardSelect;const previous=sel.value;
 sel.innerHTML='<option value="">Selecione o cartão</option>'+S.cartoes.map(c=>`<option value="${c.id}">${escHtml(c.bank)}${c.nome?' · '+escHtml(c.nome):''} · vence dia ${c.dueDay}</option>`).join('');
 if(S.cartoes.some(c=>String(c.id)===previous))sel.value=previous;
}
function recurrenceCategories(){
 const type=$('rec-type').value,cat=$('rec-category'),prev=cat.value;
 cat.innerHTML='<option value="">Escolha a categoria</option>'+Object.keys(CATEGORIAS[type]||{}).filter(n=>n!=='Cartão de crédito').map(n=>`<option value="${escHtml(n)}">${escHtml(n)}</option>`).join('');
 if(Object.prototype.hasOwnProperty.call(CATEGORIAS[type]||{},prev))cat.value=prev;
 recurrenceSubcategories();
}
function recurrenceSubcategories(){
 const subs=$('rec-subcategory'),prev=subs.value;
 const arr=(CATEGORIAS[$('rec-type').value]||{})[$('rec-category').value]||[];
 const permitidas=arr.filter(s=>s!=='Dinheiro do mês passado');
 const opcoes=permitidas.includes('Outros')?permitidas:[...permitidas,'Outros'];
 subs.innerHTML='<option value="">Escolha a subcategoria</option>'+opcoes.map(s=>`<option value="${escHtml(s)}">${escHtml(s)}</option>`).join('');
 if(opcoes.includes(prev))subs.value=prev;
}
function recurrenceType(){
 const sel=$('rec-method');
 const accountRow=$('rec-account-mode-row');
 if(accountRow){
  accountRow.hidden=editingRecMode==='cartao';
  accountRow.style.display=editingRecMode==='cartao'?'none':'';
 }
 if(editingRecMode==='cartao'){
  // Dentro de "Recorrentes do cartão" não existe forma de movimentação:
  // o contexto já define que é uma despesa no cartão de crédito.
  $('rec-type').value='saida';
  sel.innerHTML='<option value="cartao">Cartão de crédito</option>';
  sel.value='cartao';
  if(accountRow)accountRow.hidden=true;
 }else{
  if(accountRow)accountRow.hidden=false;
  const entrada=$('rec-type').value==='entrada';
  if(entrada)sel.innerHTML='<option value="recebimento">Recebimento / salário</option><option value="pix">Pix recebido</option><option value="transferencia">Transferência recebida</option>';
  else sel.innerHTML='<option value="debito_automatico">Débito automático</option><option value="debito">Débito</option><option value="boleto">Boleto</option><option value="pix">Pix</option><option value="transferencia">Transferência</option>';
 }
 placeCardRow();
 recurrenceCategories();recurrenceTiming();recurrenceConfirmation();
}
function recurrenceConfirmation(){
 const row=$('rec-confirm-row'),check=$('rec-confirm'),note=$('rec-confirm-note');
 if(!row||!check)return;
 const metodo=$('rec-method').value;
 const saida=editingRecMode==='conta'&&$('rec-type').value==='saida';
 const boleto=saida&&metodo==='boleto';
 const opcional=saida&&['pix','transferencia'].includes(metodo);
 row.hidden=!(boleto||opcional);
 if(boleto){check.checked=true;check.disabled=true;note.textContent='Boleto sempre fica como conta a pagar até você confirmar.';}
 else{check.disabled=false;note.textContent='Ative quando o pagamento depender de você, em vez de ocorrer automaticamente.';}
}
function recurrenceTiming(){
 const mensal=$('rec-frequency').value==='mensal';
 const recebimento=editingRecMode==='conta'&&$('rec-type').value==='entrada';
 $('rec-day-label').hidden=!mensal;
 $('rec-date-label').hidden=false;
 $('rec-day').required=mensal;$('rec-start').required=true;
 $('rec-day-label').firstChild.textContent=recebimento?'Dia do recebimento':'Dia da cobrança';
 $('rec-date-label').firstChild.textContent=mensal?'Ativa desde':(recebimento?'Data do próximo recebimento':'Data da próxima cobrança');
 $('rec-guidance').textContent=mensal
  ?(editingRecMode==='cartao'
    ?'Informe o dia da cobrança e desde quando a recorrência existe. Ex.: cartão com vencimento dia 10: a fatura de outubro reúne cobranças de 10/09 a 09/10; uma cobrança em 10/10 já pertence à fatura de novembro.'
    :'Informe o dia e desde quando a recorrência existe. Boleto fica como conta a pagar até você confirmar; Pix e transferência podem exigir confirmação.')
  :(editingRecMode==='cartao'
    ?'Para frequência semanal ou anual, informe a data da próxima cobrança. O vencimento e o pagamento da fatura são separados.'
    :'Para frequência semanal ou anual, informe a data do próximo pagamento ou recebimento. O aplicativo não consulta bancos: confira a movimentação efetiva.');
}
function openRecEditor(id=null,mode='conta',reactivate=false,priceUpdate=false){
 const r=S.recorrentes.find(x=>String(x.id)===String(id));editingRecId=r?r.id:null;
 editingRecMode=r?(r.metodo==='cartao'?'cartao':'conta'):mode;
 editingRecReactivation=!!(reactivate&&r&&r.fim&&r.fim<=today());
 editingRecPriceUpdate=!!(priceUpdate&&r&&!editingRecReactivation);
 const area=$(editingRecMode==='cartao'?'rec-cartao-area':'recorrentes-area');
 const list=area.querySelector('.rec-list');
 list.parentNode.insertBefore($('rec-form'),list);
 $('rec-form').hidden=false;
 $('rec-form-title').textContent=editingRecReactivation
  ?'Reativar '+(editingRecMode==='cartao'?'recorrência do cartão':'registro recorrente')
  :editingRecPriceUpdate
    ?'Atualizar valor · '+(editingRecMode==='cartao'?'recorrência do cartão':'registro recorrente')
    :r?'Editar '+(editingRecMode==='cartao'?'recorrência do cartão':'registro recorrente'):(editingRecMode==='cartao'?'Nova recorrência do cartão':'Novo registro recorrente');
 $('rec-name').value=r?r.nome:'';$('rec-value').value=r?r.valor:'';
 $('rec-type').value=editingRecMode==='cartao'?'saida':r?r.tipo:'saida';
 recurrenceType();
 if(editingRecMode!=='cartao')$('rec-method').value=r?r.metodo:'debito_automatico';
 placeCardRow();cardOptions();cardSelect.value=r&&r.cartaoId?String(r.cartaoId):'';
 recurrenceConfirmation();
 if($('rec-confirm')&&r&&r.metodo!=='boleto')$('rec-confirm').checked=!!r.exigirConfirmacao;
 $('rec-category').value=r?r.categoria:'';recurrenceSubcategories();$('rec-subcategory').value=r?(r.categoria==='Alimentação'?({'Feira':'Feira e hortifruti','Hortifruti':'Feira e hortifruti','Açougue':'Mercado','Peixaria':'Mercado','Bebidas':'Mercado','Almoço':'Restaurante','Jantar':'Restaurante','Lanche':'Lanches e fast-food','Lanchonete':'Lanches e fast-food','Café':'Confeitaria e doces','Confeitaria':'Confeitaria e doces','Sorveteria':'Confeitaria e doces','Marmita':'Almoço no trabalho'}[r.subcategoria]||r.subcategoria):r.subcategoria):'';
 $('rec-frequency').value=r?r.frequencia:'mensal';$('rec-start').value=editingRecReactivation||editingRecPriceUpdate?today():r?r.inicio:today();
 $('rec-day').value=r&&r.frequencia==='mensal'?String(r.diaCobranca||Number(r.inicio.slice(8))):'';
 recurrenceTiming();
 if(editingRecReactivation)$('rec-date-label').firstChild.textContent='Reativar desde';
 if(editingRecPriceUpdate)$('rec-date-label').firstChild.textContent='Novo valor a partir de';
 $('rec-submit').textContent=editingRecReactivation?'Reativar':editingRecPriceUpdate?'Atualizar valor':r?'Salvar alterações':'Salvar recorrência';

 // Só depois de o formulário estar pronto a janela é aberta.
 if(editingRecMode==='conta')setRecAreaExpanded(true);
 else setCardRecAreaExpanded(true);

 // Sempre abre a edição mostrando o início do formulário.
 const panelContent=document.getElementById('action-panel-content');
 if(panelContent)panelContent.scrollTop=0;
 requestAnimationFrame(()=>{
  if(panelContent)panelContent.scrollTop=0;
  try{$('rec-name').focus({preventScroll:true});}catch(_){$('rec-name').focus();}
 });
}
function setRecAreaExpanded(expanded){
 if(expanded){
   $('rec-body').hidden=false;
   if(!(floatingPanelState&&floatingPanelState.node===section)){
     abrirPainelFlutuante(section,'Registros recorrentes',$('rec-toggle'));
   }
 }else if(floatingPanelState&&floatingPanelState.node===section)fecharPainelFlutuante();
 else section.hidden=true;
}
function setCardRecAreaExpanded(expanded){
 if(expanded){
   $('rec-card-body').hidden=false;
   if(!(floatingPanelState&&floatingPanelState.node===cardSection)){
     abrirPainelFlutuante(cardSection,'Recorrentes do cartão',$('rec-card-toggle'));
   }
 }else if(floatingPanelState&&floatingPanelState.node===cardSection)fecharPainelFlutuante();
 else cardSection.hidden=true;
}
function closeRecEditor(){
 $('rec-form').hidden=true;
 editingRecId=null;
 editingRecMode='conta';
 editingRecReactivation=false;
 editingRecPriceUpdate=false;
 const accountRow=$('rec-account-mode-row');
 if(accountRow){accountRow.hidden=false;accountRow.style.display='';}
 placeCardRow();
 $('rec-body').appendChild($('rec-form'));
}
window.onFloatingPanelClosed=function(id){
 if(id==='recorrentes-area'||id==='rec-cartao-area')closeRecEditor();
};
function cardForecasts(){
 const hoje=today(),horizon=new Date(hoje+'T12:00:00');horizon.setMonth(horizon.getMonth()+36);
 const selecionado=new Date(cartaoMes.getFullYear(),cartaoMes.getMonth()+13,1,12);
 if(selecionado>horizon)horizon.setTime(selecionado.getTime());
 const fim=isoDate(horizon.getFullYear(),horizon.getMonth(),horizon.getDate());
 return S.recorrentes.filter(r=>r.metodo==='cartao'&&!r.excluida).flatMap(r=>ocorrencias(r,fim).filter(d=>d>hoje&&!originalJaRegistrado(r,d)).map(data=>{
  const card=S.cartoes.find(c=>String(c.id)===String(r.cartaoId));if(!card)return null;
  return {id:'rec-prev-'+r.id+'-'+data,data,desc:r.nome,tipo:'compra',val:valorRecorrenteNaData(r,data),parcelas:1,vencDia:card.dueDay,closeDay:card.closeDay,cardId:card.id,banco:card.bank,nomeCartao:card.nome||'',cardColor:card.color,categoria:r.categoria,subcategoria:r.subcategoria,gastoTipo:'',recorrenciaId:r.id,recorrenciaData:data,previsto:true};
 }).filter(Boolean));
}
function cashForecastsForMonth(y,m){
 const last=isoDate(y,m,new Date(y,m+1,0).getDate());
 return S.recorrentes.filter(r=>r.metodo!=='cartao'&&!r.excluida).flatMap(r=>ocorrencias(r,last)
  .filter(d=>d.slice(0,7)===last.slice(0,7)&&(!saldoInicialValido(S.saldoInicial)||d>S.saldoInicial.data)&&!originalJaRegistrado(r,d))
  .map(data=>{
    const manual=exigeConfirmacao(r);
    if(!manual&&data<=today())return null;
    return {id:'rec-futuro-'+r.id+'-'+data,data,desc:r.nome,val:valorRecorrenteNaData(r,data),tipo:r.tipo,categoria:r.categoria,subcategoria:r.subcategoria,pagamento:r.metodo,auto:true,previsto:data>today(),recorrenciaPendente:manual,recorrenciaId:r.id,recorrenciaData:data};
  }).filter(Boolean)).sort((a,b)=>a.data.localeCompare(b.data));
}
function pendingRecurringObligationsUntil(fim){
 if(!dataISOValida(fim))return [];
 return S.recorrentes.filter(r=>!r.excluida&&r.metodo!=='cartao'&&exigeConfirmacao(r)).flatMap(r=>
   ocorrencias(r,fim).filter(data=>(!saldoInicialValido(S.saldoInicial)||data>S.saldoInicial.data)&&!originalJaRegistrado(r,data))
    .map(data=>({data,desc:r.nome,val:valorRecorrenteNaData(r,data),tipo:r.tipo,recorrenciaId:r.id,recorrenciaData:data}))
 );
}
// O Extrato exibe previsões e contas a pagar; só o pagamento confirmado entra no saldo real.
window.cashRecurringForecasts=cashForecastsForMonth;
window.pendingRecurringObligationsUntil=pendingRecurringObligationsUntil;

function syncRecurring(){
 if(!Array.isArray(S.recorrentes)||!S.recorrentes.length){renderRecurring();return false;}
 let changed=migrarCicloRecorrentesCartao();const hoje=today();
 // O mês futuro no cartão é previsão derivada do cadastro, não uma compra duplicada no JSON.
 for(const r of S.recorrentes){
  if(r.excluida)continue;
  const card=r.metodo==='cartao'?S.cartoes.find(c=>String(c.id)===String(r.cartaoId)):null;
  if(r.metodo!=='cartao'&&exigeConfirmacao(r))continue;
  for(const data of ocorrencias(r,hoje)){
   if(originalJaRegistrado(r,data))continue;
   if(r.metodo==='cartao'){
    if(!card)continue;
    S.cartao.push({id:novoIdGlobal(),data,desc:r.nome,tipo:'compra',val:valorRecorrenteNaData(r,data),parcelas:1,vencDia:card.dueDay,closeDay:card.closeDay,cardId:card.id,banco:card.bank,nomeCartao:card.nome||'',cardColor:card.color,categoria:r.categoria,subcategoria:r.subcategoria,gastoTipo:'',recorrenciaId:r.id,recorrenciaData:data});changed=true;
   }else{
    if(saldoInicialValido(S.saldoInicial)&&data<=S.saldoInicial.data)continue;
    S.extrato.push({id:novoIdExtrato(),data,desc:r.nome,tipo:r.tipo,val:valorRecorrenteNaData(r,data),categoria:r.categoria,subcategoria:r.subcategoria,gastoTipo:'',pagamento:r.metodo,recorrenciaId:r.id,recorrenciaData:data,geradoAutomaticamente:true});changed=true;
   }
  }
 }
 if(changed){saveData();renderCartao();renderExtrato();updateResumo();}
 renderRecurring();return changed;
}
window.abrirPagamentoRecorrente=function(id,data){
 const rec=S.recorrentes.find(x=>String(x.id)===String(id));
 if(!rec||!exigeConfirmacao(rec)||!dataISOValida(data)||originalJaRegistrado(rec,data))return;
 abrirPagamentoPendente({kind:'recorrente',recorrenciaId:rec.id,nome:rec.nome,valor:valorRecorrenteNaData(rec,data),vencimento:data,metodo:rec.metodo});
};
window.confirmRecurringPayment=function(id,vencimento,pagamento){
 const rec=S.recorrentes.find(x=>String(x.id)===String(id));
 if(!rec||!exigeConfirmacao(rec)||!dataISOValida(vencimento)||originalJaRegistrado(rec,vencimento))return false;
 S.extrato.push({id:novoIdExtrato(),data:pagamento.data,desc:rec.nome,tipo:rec.tipo,val:pagamento.valor,categoria:rec.categoria,subcategoria:rec.subcategoria,gastoTipo:'',pagamento:pagamento.metodo,recorrenciaId:rec.id,recorrenciaData:vencimento,vencimentoPagamento:vencimento,pagoConfirmado:true,geradoAutomaticamente:false});
 return true;
};

function recurringNext(r){
 const horizon=new Date(today()+'T12:00:00');horizon.setFullYear(horizon.getFullYear()+3);
 const end=isoDate(horizon.getFullYear(),horizon.getMonth(),horizon.getDate());
 return ocorrencias(r,end).find(d=>d>=today())||'';
}
function renderRecurring(){
 if(!$('rec-list')||!$('rec-card-list'))return;cardOptions();
 const registros=S.recorrentes.filter(r=>!r.excluida).slice().sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR'));
 function itemHtml(r){
   const next=recurringNext(r),ended=!!r.fim&&r.fim<=today();
   const freq={semanal:'Semanal',mensal:'Mensal',anual:'Anual'}[r.frequencia]||r.frequencia;
   const card=S.cartoes.find(c=>String(c.id)===String(r.cartaoId));
   const excluir='<button class="rec-button delete" type="button" data-recdelete="'+r.id+'" aria-label="Excluir recorrência '+escHtml(r.nome)+'">Excluir</button>';
   const action=ended
    ?'<button class="rec-button primary" type="button" data-recreactivate="'+r.id+'">Reativar</button>'+excluir
    :'<button class="rec-button" type="button" data-recprice="'+r.id+'">Atualizar valor</button><button class="rec-button danger" type="button" data-recend="'+r.id+'">Encerrar</button>'+excluir;
   const actions='<span class="rec-inline-actions"><button class="rec-button" type="button" data-recedit="'+r.id+'" aria-label="Editar '+escHtml(r.nome)+'">✎ Editar</button>'+action+'</span>';
   if(r.metodo==='cartao'){
    const cobranca=r.frequencia==='mensal'?'Dia da cobrança: '+(r.diaCobranca||Number(r.inicio.slice(8))):'Desde: '+displayDate(r.inicio);
    const valorAtual=valorRecorrenteNaData(r,today());
    return '<div class="rec-item"><div class="rec-item-head"><span class="rec-item-name">'+escHtml(r.nome)+'</span><span class="rec-tag'+(ended?' inactive':'')+'">'+(ended?'Encerrada':'Ativa')+'</span>'+actions+'</div>'+
    '<div class="rec-item-sub"><strong style="color:#f5f5f2">−'+fmt(valorAtual)+'</strong> · '+freq+' · '+escHtml(kindLabel[r.metodo])+(card?' ('+escHtml(card.bank)+(card.nome?' · '+escHtml(card.nome):'')+')':'')+' · <span class="rec-item-date-inline">'+cobranca+(ended&&r.fim?' · Encerrada em: '+displayDate(r.fim):next?' · Próxima: '+displayDate(next):'')+'</span></div></div>';
   }
   const dia=r.frequencia==='mensal'?(r.tipo==='entrada'?'Dia do recebimento: ':'Dia da cobrança: ')+(r.diaCobranca||Number(r.inicio.slice(8))):'Desde: '+displayDate(r.inicio);
   const confirmacao=exigeConfirmacao(r)?' · confirmação manual':'';
   const valorAtual=valorRecorrenteNaData(r,today());
   return '<div class="rec-item"><div class="rec-item-head"><span class="rec-item-name">'+escHtml(r.nome)+'</span><span class="rec-tag'+(ended?' inactive':'')+'">'+(ended?'Encerrada':'Ativa')+'</span>'+actions+'</div>'+
    '<div class="rec-item-sub"><strong style="color:#f5f5f2">'+(r.tipo==='saida'?'−':'+')+fmt(valorAtual)+'</strong> · '+freq+' · '+escHtml(kindLabel[r.metodo]||r.metodo)+confirmacao+' · <span class="rec-item-date-inline">'+dia+(ended&&r.fim?' · Encerrada em: '+displayDate(r.fim):next?' · Próxima: '+displayDate(next):'')+'</span></div></div>';
 }
 function html(list,empty){
  if(!list.length)return '<div class="rec-caption">'+empty+'</div>';
  const ativas=list.filter(r=>!(r.fim&&r.fim<=today()));
  const encerradas=list.filter(r=>r.fim&&r.fim<=today());
  let out='';
  if(ativas.length)out+='<div class="rec-list-section-title">Ativas</div>'+ativas.map(itemHtml).join('');
  if(encerradas.length)out+='<div class="rec-list-section-title inactive">Encerradas</div>'+encerradas.map(itemHtml).join('');
  return out;
 }
 const historicoConta=new Set(S.extrato.filter(x=>x.recorrenciaId).map(x=>String(x.recorrenciaId))).size;
 const historicoCartao=new Set(S.cartao.filter(x=>x.recorrenciaId).map(x=>String(x.recorrenciaId))).size;
 const vazioConta=historicoConta
   ?'Este JSON não trouxe os cadastros recorrentes da conta, mas ainda existem '+historicoConta+' vínculo(s) históricos no Extrato. Os lançamentos antigos foram preservados.'
   :'Nenhum registro recorrente da conta.';
 const vazioCartao=historicoCartao
   ?'Este JSON não trouxe os cadastros recorrentes do cartão, mas ainda existem '+historicoCartao+' vínculo(s) históricos nas compras. Os lançamentos antigos foram preservados.'
   :'Nenhuma recorrência cadastrada no cartão.';
 $('rec-list').innerHTML=html(registros.filter(r=>r.metodo!=='cartao'),vazioConta);
 const ano=cartaoMes.getFullYear(),mes=cartaoMes.getMonth(),ref=monthKey(ano,mes);
 const fees=S.cartoes.filter(c=>valorMensalidadeNoMes(c,ano,mes)>0);
 const listaFee=fees.length?'<div class="rec-list-section-title">Mensalidades dos cartões · '+ref+'</div>'+
 fees.map(c=>'<div class="rec-item"><div class="rec-item-head"><span class="rec-item-name">Mensalidade · '+escHtml(nomeCartaoResumo(c))+'</span><span class="rec-inline-actions">'+
 '<button type="button" class="rec-button" data-feeedit="'+c.id+'">✎ Editar</button>'+
 '<button type="button" class="rec-button delete" data-feedelete="'+c.id+'" data-feemonth="'+ref+'">Excluir</button></span></div>'+
 '<div class="rec-item-sub">−'+fmt(valorMensalidadeNoMes(c,ano,mes))+' · Fatura '+ref+'</div></div>').join(''):'';
 $('rec-card-list').innerHTML=(registros.some(r=>r.metodo==='cartao')?html(registros.filter(r=>r.metodo==='cartao'),vazioCartao):listaFee?'':html([],vazioCartao))+listaFee;
}
function saveRecEditor(event){
 event.preventDefault();
 const existing=S.recorrentes.find(x=>String(x.id)===String(editingRecId));
 const nome=$('rec-name').value.trim(),valor=Number($('rec-value').value);
 const tipo=editingRecMode==='cartao'?'saida':$('rec-type').value;
 const metodo=editingRecMode==='cartao'?'cartao':$('rec-method').value;
 const cartaoId=editingRecMode==='cartao'?Number($('rec-card').value):null;
 const dataBase=$('rec-start').value;
 const reativando=!!(existing&&editingRecReactivation);
 const atualizandoValor=!!(existing&&editingRecPriceUpdate);
 let inicio=dataBase;const fim=reativando?null:existing?existing.fim||null:null,frequencia=$('rec-frequency').value,categoria=$('rec-category').value,subcategoria=$('rec-subcategory').value;
 const mensal=frequencia==='mensal';
 const diaCobranca=mensal?Number($('rec-day').value):null;
 if(mensal){
  if($('rec-day').value.trim()===''||!Number.isInteger(diaCobranca)||diaCobranca<1||diaCobranca>31){appAlert('Informe o dia do mês entre 1 e 31.');return;}
  if(!dataISOValida(dataBase)){appAlert(reativando?'Informe desde quando a recorrência volta a ficar ativa.':atualizandoValor?'Informe a partir de quando o novo valor passa a valer.':'Informe desde quando essa recorrência existe.');return;}
  if(reativando&&existing.fim&&dataBase<existing.fim){appAlert('A reativação não pode começar antes da data em que a recorrência foi encerrada.');return;}
  inicio=existing?existing.inicio:proximaCobrancaMensal(dataBase,diaCobranca);
 }
 if(!nome||!valorMonetarioValido(valor)||valor<=0||!dataISOValida(inicio)||fim&&!dataISOValida(fim)||fim&&fim<=inicio||!['semanal','mensal','anual'].includes(frequencia)||!['entrada','saida'].includes(tipo)||!categoria||!subcategoria){appAlert('Preencha descrição, valor, categoria e datas válidas.');return;}
 if(tipo==='entrada'&&!['recebimento','pix','transferencia'].includes(metodo)||tipo==='saida'&&!['cartao','debito_automatico','debito','boleto','pix','transferencia'].includes(metodo)){appAlert('Escolha uma forma de pagamento válida.');return;}
 if((editingRecMode==='cartao')!==(metodo==='cartao')){appAlert('Escolha a aba correspondente ao registro.');return;}
 if(metodo==='cartao'&&!S.cartoes.some(c=>String(c.id)===String(cartaoId))){appAlert('Cadastre e selecione um cartão antes de salvar.');return;}
 let novoId=novoIdGlobal();while(S.recorrentes.some(x=>String(x.id)===String(novoId)))novoId++;
 const exigirConfirmacao=metodo==='boleto'||(['pix','transferencia'].includes(metodo)&&!!($('rec-confirm')&&$('rec-confirm').checked));
 if(atualizandoValor){
  if(!valorMonetarioValido(valor)||valor<=0){appAlert('Informe um novo valor válido.');return;}
  const atualizado={...existing};
  atualizado.valorHistorico=Array.isArray(existing.valorHistorico)?existing.valorHistorico.slice():[];
  if(!atualizado.valorHistorico.length){
    atualizado.valorHistorico.push({desde:existing.vigenteDesde||existing.inicio,valor:Number(existing.valor)});
  }
  atualizado.valorHistorico=atualizado.valorHistorico.filter(x=>x.desde!==dataBase);
  atualizado.valorHistorico.push({desde:dataBase,valor:Math.round(valor*100)/100});
  atualizado.valorHistorico.sort((a,b)=>a.desde.localeCompare(b.desde));
  atualizado.valor=Math.round(valor*100)/100;
  const idx=S.recorrentes.findIndex(x=>String(x.id)===String(existing.id));S.recorrentes[idx]=atualizado;
  closeRecEditor();saveData();syncRecurring();renderExtrato();renderCartao();updateResumo();renderRecurring();
  appAlert('Valor atualizado. Lançamentos anteriores foram preservados; o novo valor passa a valer na data escolhida.');
  return;
 }
 const newRecord={id:existing?existing.id:novoId,nome,valor:Math.round(valor*100)/100,tipo,metodo,cartaoId,inicio,fim,frequencia,categoria,subcategoria,excluida:false,cicloFaturaV2:true,cicloFaturaV3:true,...(existing&&Array.isArray(existing.valorHistorico)?{valorHistorico:existing.valorHistorico.slice()}:{}),...(exigirConfirmacao?{exigirConfirmacao:true}:{}),...(mensal?{diaCobranca}:{})};
 if(existing){
  // O histórico já lançado permanece. Na reativação, novas ocorrências passam a valer da data escolhida.
  newRecord.vigenteDesde=reativando?dataBase:datePlusOne(today());
  const idx=S.recorrentes.findIndex(x=>String(x.id)===String(existing.id));S.recorrentes[idx]=newRecord;
 }else{
  newRecord.vigenteDesde=dataBase;
  S.recorrentes.push(newRecord);
 }
 closeRecEditor();saveData();syncRecurring();renderExtrato();renderCartao();updateResumo();
 appAlert(reativando?'Recorrência reativada. O histórico anterior foi preservado.':existing?'Cadastro editado. Movimentações passadas foram preservadas; mudanças valem a partir de amanhã.':'Recorrência cadastrada. Previsões futuras aparecem nas abas correspondentes.');
}
async function endRecurring(id){
 const r=S.recorrentes.find(x=>String(x.id)===String(id));if(!r||r.excluida)return;
 if(r.fim&&r.fim<=today())return;
 if(!await appConfirm('Encerrar '+r.nome+'? Os lançamentos anteriores serão mantidos no histórico e as próximas ocorrências deixarão de ser geradas.'))return;
 r.fim=today();
 r.excluida=false;
 saveData();syncRecurring();renderCartao();renderExtrato();updateResumo();renderRecurring();
 appAlert('Recorrência encerrada. O histórico foi preservado.');
}
function reactivateRecurring(id){
 const r=S.recorrentes.find(x=>String(x.id)===String(id));if(!r||r.excluida||!r.fim||r.fim>today())return;
 openRecEditor(r.id,r.metodo==='cartao'?'cartao':'conta',true);
}
function updateRecurringPrice(id){
 const r=S.recorrentes.find(x=>String(x.id)===String(id));if(!r||r.excluida||r.fim&&r.fim<=today())return;
 openRecEditor(r.id,r.metodo==='cartao'?'cartao':'conta',false,true);
}
async function deleteRecurring(id){
 const r=S.recorrentes.find(x=>String(x.id)===String(id));
 if(!r||r.excluida)return;
 const ativa=!r.fim||r.fim>today();
 const mensagem='Excluir a recorrência '+r.nome+'? '
   +(ativa?'Ela deixará de gerar novas cobranças. ':'')
   +'As compras e movimentações já registradas no Extrato/Cartão serão preservadas.';
 if(!await appConfirm(mensagem))return;
 // A exclusão é prospectiva: nenhuma compra/fatura passada é removida.
 if(ativa)r.fim=today();
 r.excluida=true;
 if(String(editingRecId)===String(r.id))closeRecEditor();
 saveData();renderRecurring();renderExtrato();renderCartao();updateResumo();
 appAlert('Recorrência excluída. Os lançamentos anteriores foram preservados.');
}
function ignoreRecurring(row){
 if(!row||!row.recorrenciaId||!row.recorrenciaData)return;
 const id=String(row.recorrenciaId)+'|'+row.recorrenciaData;
 if(!S.recorrenciaIgnoradas.includes(id))S.recorrenciaIgnoradas.push(id);
}
// O JSON antigo continua aceito; os novos campos são opcionais e validados.
const oldValidate=validarDadosImportados;
validarDadosImportados=function(file){
 const dados=oldValidate(file);
 if(dados.recorrentes!==undefined){
  if(!Array.isArray(dados.recorrentes)||dados.recorrentes.length>2000)throw Error('Cadastro de recorrências inválido.');
  const ids=new Set();
  for(const r of dados.recorrentes){
   if(!r||typeof r!=='object'||!Number.isSafeInteger(Number(r.id))||Number(r.id)<=0||ids.has(String(r.id))||typeof r.nome!=='string'||!r.nome.trim()||r.nome.length>75||!valorMonetarioValido(r.valor)||r.valor<=0||!['entrada','saida'].includes(r.tipo)||!['cartao','debito_automatico','debito','boleto','pix','transferencia','recebimento'].includes(r.metodo)||!['semanal','mensal','anual'].includes(r.frequencia)||!dataISOValida(r.inicio)||r.fim!==null&&r.fim!==undefined&&!dataISOValida(r.fim)||r.vigenteDesde&&!dataISOValida(r.vigenteDesde)||r.diaCobranca!==undefined&&r.diaCobranca!==null&&(!Number.isInteger(r.diaCobranca)||r.diaCobranca<1||r.diaCobranca>31||r.frequencia!=='mensal'))throw Error('Recorrência inválida no arquivo.');
   if(r.exigirConfirmacao!==undefined&&typeof r.exigirConfirmacao!=='boolean')throw Error('Confirmação de recorrência inválida.');
   if(r.cicloFaturaV2!==undefined&&typeof r.cicloFaturaV2!=='boolean')throw Error('Versão do ciclo da recorrência inválida.');
   if(r.cicloFaturaV3!==undefined&&typeof r.cicloFaturaV3!=='boolean')throw Error('Versão atual do ciclo da recorrência inválida.');
   if(r.valorHistorico!==undefined){
    if(!Array.isArray(r.valorHistorico)||r.valorHistorico.length>500||r.valorHistorico.some(x=>!x||!dataISOValida(x.desde)||!valorMonetarioValido(Number(x.valor))||Number(x.valor)<=0))throw Error('Histórico de valores da recorrência inválido.');
   }
   ids.add(String(r.id));
  }
 }
 if(dados.recorrenciaIgnoradas!==undefined&&(!Array.isArray(dados.recorrenciaIgnoradas)||dados.recorrenciaIgnoradas.length>100000||dados.recorrenciaIgnoradas.some(x=>typeof x!=='string'||!/^[0-9]+\|\d{4}-\d\d-\d\d$/.test(x))))throw Error('Exceções recorrentes inválidas.');
 return dados;
};
const oldApply=applyDataFile;
applyDataFile=function(file){
 const dados=validarDadosImportados(file);
 const former=S.recorrentes;S.recorrentes=[];
 try{oldApply(file);}catch(error){S.recorrentes=former;throw error;}
 S.recorrentes=Array.isArray(dados.recorrentes)?dados.recorrentes:[];
 S.recorrenciaIgnoradas=Array.isArray(dados.recorrenciaIgnoradas)?dados.recorrenciaIgnoradas:[];
 const added=syncRecurring();renderRecurring();renderCartao();renderExtrato();updateResumo();
 // Restauração assíncrona pode reaplicar o status antigo de salvamento após o cadastro ser gerado.
 if(added)setTimeout(()=>{hasUnsavedChanges=true;saveData();},0);
};
const oldCardList=renderRegisteredCards;
renderRegisteredCards=function(){oldCardList();cardOptions();};
const oldGetMap=getMesMap;
getMesMap=function(){
 const map=oldGetMap();for(const purchase of cardForecasts()){
  const card=S.cartoes.find(c=>String(c.id)===String(purchase.cardId));if(!card)continue;
  const d=dueDateFor(new Date(purchase.data+'T12:00:00'),card.dueDay,0,card.closeDay);
  const month=monthKey(d.getFullYear(),d.getMonth());map[month]=(map[month]||0)+purchase.val;
 }return map;
};
const oldGetParcelas=getParcelasCartao;
getParcelasCartao=function(){
 const rows=oldGetParcelas();
 return rows.concat(cardForecasts().map(x=>{
  const d=dueDateFor(new Date(x.data+'T12:00:00'),x.vencDia,0,x.closeDay);
  return {id:x.id+'-0',cardId:x.cardId,data:isoDate(d.getFullYear(),d.getMonth(),d.getDate()),desc:'Cartão previsto - '+x.desc,tipo:'cartao',categoria:x.categoria,subcategoria:x.subcategoria,val:x.val,auto:true,previsto:true};
 }));
};
// Mesmo modelo de lançamentos para compras avulsas e assinaturas futuras;
// a previsão não vira registro persistido até chegar sua data.
window.cardRecurringForecasts=cardForecasts;
window.editRecurringCardForecast=id=>openRecEditor(id,'cartao');
window.refreshRecorrentes=renderRecurring;
window.excluirPrevisaoRecorrenteCartao=async function(id,data){
 const rec=S.recorrentes.find(x=>String(x.id)===String(id));
 if(!rec||rec.excluida||rec.metodo!=='cartao'||!dataISOValida(data))return;
 if(!await appConfirm('Remover apenas a cobrança de '+rec.nome+' de '+data+'? As demais continuarão agendadas.'))return;
 const chave=String(rec.id)+'|'+data;
 if(!S.recorrenciaIgnoradas.includes(chave))S.recorrenciaIgnoradas.push(chave);
 saveData();renderCartao();renderExtrato();renderRecurring();updateResumo();
 appAlert('Cobrança recorrente removida somente desta fatura.');
};

function abrirCobrancaRecorrenteCartao(row){
 const dialog=$('card-occurrence-editor');
 dialog.dataset.purchaseId=String(row.id);
 $('card-occurrence-name').textContent=row.desc||'Cobrança recorrente';
 $('card-occurrence-date').value=row.data;
 $('card-occurrence-date').max=today();
 $('card-occurrence-value').value=Number(row.val).toFixed(2);
 abrirJanela(dialog.id);
}
window.salvarCobrancaRecorrenteCartao=function(){
 const dialog=$('card-occurrence-editor');
 if(dialog.hidden)return;
 const idx=S.cartao.findIndex(x=>String(x.id)===dialog.dataset.purchaseId&&x.recorrenciaId);
 if(idx<0){fecharJanela(dialog.id);return;}
 const row=S.cartao[idx],data=$('card-occurrence-date').value,val=$('card-occurrence-value').valueAsNumber;
 if(!dataISOValida(data)||data>today()||!valorMonetarioValido(val)||val<=0){
  appAlert('Informe uma data até hoje e um valor positivo com até duas casas decimais.');return;
 }
 const meses=[...new Set(S.extrato.filter(x=>x.tipo==='saida'&&String(x.cardId)===String(row.cardId)&&x.faturaMes).map(x=>x.faturaMes))];
 const antes=meses.map(mes=>{
  const pago=pagoNaFaturaFinanceira(row.cardId,mes);
  return {mes,pago,excesso:Math.max(0,pago-totalDaFaturaFinanceira(row.cardId,mes))};
 });
 // A data de referência da recorrência não muda: evita recriar a cobrança original.
 const atualizada={...row,data,val:Math.round(val*100)/100};
 S.cartao[idx]=atualizada;
 let aceita=false;
 try{
  const conflito=antes.find(x=>Math.max(0,x.pago-totalDaFaturaFinanceira(row.cardId,x.mes))>x.excesso);
  if(conflito){appAlert('A alteração deixaria a fatura '+conflito.mes+' abaixo do valor já pago. Confira o pagamento antes de salvar.');return;}
  aceita=true;
 }finally{if(!aceita)S.cartao[idx]=row;}
 fecharJanela(dialog.id);saveData();renderCartao();renderExtrato();updateResumo();
 appAlert('Cobrança corrigida. A assinatura e as outras cobranças foram preservadas.');
};
const oldEditPurchase=editCartao;
editCartao=function(id){
 const row=S.cartao.find(x=>String(x.id)===String(id));
 if(row&&row.recorrenciaId){abrirCobrancaRecorrenteCartao(row);return;}
 oldEditPurchase(id);
};
const oldDelCC=delCC;
delCC=function(id){const row=S.cartao.find(x=>String(x.id)===String(id));oldDelCC(id);if(row&&!S.cartao.some(x=>String(x.id)===String(id))){ignoreRecurring(row);saveData();renderRecurring();}};
const oldDelExt=delExt;
delExt=function(id){const row=S.extrato.find(x=>String(x.id)===String(id));oldDelExt(id);if(row&&!S.extrato.some(x=>String(x.id)===String(id))){ignoreRecurring(row);saveData();renderRecurring();}};
const oldDelCard=delRegisteredCard;
delRegisteredCard=function(id){if(S.recorrentes.some(r=>!r.excluida&&r.metodo==='cartao'&&String(r.cartaoId)===String(id))){appAlert('Este cartão está vinculado a uma recorrência. Encerre ou exclua o cadastro antes de removê-lo.');return;}oldDelCard(id);};
$('rec-toggle').addEventListener('click',()=>setRecAreaExpanded(!(floatingPanelState&&floatingPanelState.node===section)));
$('rec-card-toggle').addEventListener('click',()=>setCardRecAreaExpanded(!(floatingPanelState&&floatingPanelState.node===cardSection)));
$('rec-open').addEventListener('click',()=>openRecEditor());$('rec-close').addEventListener('click',closeRecEditor);
$('rec-card-open').addEventListener('click',()=>openRecEditor(null,'cartao'));
$('rec-form').addEventListener('submit',saveRecEditor);
$('rec-type').addEventListener('change',recurrenceType);
$('rec-method').addEventListener('change',()=>{placeCardRow();recurrenceConfirmation();});
$('rec-category').addEventListener('change',recurrenceSubcategories);
$('rec-frequency').addEventListener('change',recurrenceTiming);
for(const listId of ['rec-list','rec-card-list'])$(listId).addEventListener('click',event=>{
 const btn=event.target.closest('button');if(!btn)return;
 if(btn.dataset.recedit)openRecEditor(btn.dataset.recedit);
 if(btn.dataset.recprice)updateRecurringPrice(btn.dataset.recprice);
 if(btn.dataset.recend)void endRecurring(btn.dataset.recend);
 if(btn.dataset.recreactivate)reactivateRecurring(btn.dataset.recreactivate);
 if(btn.dataset.recdelete)void deleteRecurring(btn.dataset.recdelete);
 if(btn.dataset.feeedit)editarCartaoCadastrado(Number(btn.dataset.feeedit));
 if(btn.dataset.feedelete)abrirExclusaoMensalidadeCartao(Number(btn.dataset.feedelete),btn.dataset.feemonth);
});
const oldShowPage=showPage;
showPage=function(id,btn){oldShowPage(id,btn);if(id==='extrato'||id==='cartao')renderRecurring();};
$('rec-start').value=today();recurrenceType();closeRecEditor();section.hidden=true;cardSection.hidden=true;renderRecurring();
const midnightPoll=setInterval(()=>{if(S.recorrentes.length)syncRecurring();},5*60*1000);
})();
}
