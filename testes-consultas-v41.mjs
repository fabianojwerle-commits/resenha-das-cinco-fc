export async function testarConsultas(criarConsultas) {
 const assert=(v,m)=>{if(!v)throw Error(m)};
 const calls=[],rows=[],actions=[],fields=[];
 const el=()=>({value:'',children:[],append(...a){this.children.push(...a)},add(a){this.children.push(a)},replaceChildren(){this.children=[]}});
 const dados={resumo_recebimentos:[{forma:'pix',origem:'mensalidade',recebido:50,conciliado:50,pendente_conciliacao:0},{forma:'copa',origem:'avulso',recebido:15,conciliado:0,pendente_conciliacao:15}],consultar_previa_lista:[{nome:'Teste',categoria:'avulso',liberado:false,motivos:['Teste']}],consultar_saldos_multas:[{jogador_id:'j',valor:15,recebido:0,abonado:0,saldo:15}],consultar_suspensoes:[{jogador_id:'j',data_partida:'2027-01-02',situacao:'ativa'}],consultar_ocorrencias:[{id:'o',tipo:'teste',data_ocorrencia:'2027-01-02'}],consultar_contagem_disciplinar:[{ocorrencia_id:'o',numero:1,medida:'teste'}]};
 const db={rpc:async(n,p)=>{calls.push([n,p]);assert(n in dados,'RPC inesperada '+n);return dados[n]},from(n){return {select(){return this},eq(){return this},order(){return Promise.resolve(n==='jogadores'?[{id:'j',nome:'Teste'}]:[{id:'p',data:'2027-01-02'}])}}}};
 let ativo=true;
 const consultar=criarConsultas({db,check:x=>x,row:(...x)=>rows.push(x),money:x=>String(x),date:x=>String(x),hoje:()=> '2027-01-02',campo:(b,n,e)=>fields.push(e),action:(b,n,f)=>actions.push(f),atual:()=>ativo});
 const abrir=async(v)=>{fields.length=actions.length=rows.length=0;const b=el();await consultar(v,b,1);return b};
 let b=await abrir('financeiro');await actions[0]();assert(b.children[0].children.some(x=>x.textContent==='Total recebido: 50'),'Total Pix');assert(b.children[0].children.some(x=>x.textContent==='Total recebido: 15'),'Total Copa');fields[0].value='2027-02-01';let rejeitou=false;try{await actions[0]()}catch{rejeitou=true}assert(rejeitou,'Período inválido');
 b=await abrir('disponibilidade');fields[0].value='p';await actions[0]();assert(b.children[0].children[0].textContent.includes('Impedido'),'Disponibilidade');
 await abrir('multas');assert(rows[0][1].includes('Saldo 15'),'Saldo multa');
 await abrir('suspensoes');assert(rows[0][1].includes('ativa'),'Suspensão');
 b=await abrir('disciplina');fields[0].value='j';await actions[0]();assert(b.children[0].children[0].textContent.includes('Nº 1'),'Contagem');
 ativo=false;await abrir('multas');assert(rows.length===0,'Navegação obsoleta');
 return '6 cenários aprovados com dados simulados';
}

// Executar: node testes-consultas-v41.mjs (Node 22+)
import { criarConsultas } from './consultas-v41.js';
globalThis.document={createElement(){return {value:'',children:[],append(...a){this.children.push(...a)},add(a){this.children.push(a)},replaceChildren(){this.children=[]}}}};
globalThis.Option=function(t,v){this.text=t;this.value=v};
console.log(await testarConsultas(criarConsultas));
