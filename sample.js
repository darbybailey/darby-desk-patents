// Every company, document, passage and evidence link here is fictional.
const example = {
  format:'patent-ledger/1', fictional:true,
  facts:[
    ['P01','patent','CO1','Lumenfelt Demo','US','US','DEMO-US-01','F01','2022-01-03','2023-07-05','Priority filing · reflective weave','Mock register A, line 12','An interlocking weave with a reflective layer.'],
    ['P02','patent','CO1','Lumenfelt Demo','US','JP','DEMO-JP-07','F01','2024-04-12','2024-04-12','Publication · reflective weave','Mock register B, line 19','A reflective textile woven around a tensioned frame.'],
    ['P03','patent','CO1','Lumenfelt Demo','US','CA','DEMO-CA-11','F02','2023-05-24','2023-12-16','Publication · folded rails','Mock register C, line 2','A folding rail for deploying temporary shade.'],
    ['P04','patent','CO2','Amber Mast Demo','GB','DE','DEMO-DE-03','F03','2024-01-18','2024-06-19','Grant · panel hinge','Mock register D, line 30','A hinge with an adjustable angle stop.'],
    ['D01','10-K','CO1','Lumenfelt Demo','US','JP','DEMO-10K-A','','2024-12-31','2025-02-18','Textile pilot in Japan','Fictional annual report A, Item 1, p. 5','The Japan pilot will test a reflective weave on tensioned frames.'],
    ['D02','10-K','CO1','Lumenfelt Demo','US','CA','DEMO-10K-A','','2024-12-31','2025-02-18','Canadian distribution','Fictional annual report A, Item 2, p. 21','A new distribution location in Canada will handle shade hardware.'],
    ['D03','report','CO1','Lumenfelt Demo','US','GB','DEMO-RPT-C','','2023-11-01','2023-11-16','Supplier review','Fictional supplier report C, p. 4','The UK supplier submitted cloth samples.'],
    ['D04','20-F','CO2','Amber Mast Demo','GB','DE','DEMO-20F-B','','2024-12-31','2025-04-22','Hinge assembly in Germany','Fictional annual report B, Item 4, p. 10','The German workshop assembles adjustable panel hinges.']
  ].map(values => Object.fromEntries(Ledger.columns.map((name,i)=>[name,values[i]]))),
  links:[{patent:'P02',disclosure:'D01',reviewed:'2025-03-10',reason:'Both passages mention a reflective weave on tensioned frames. Product use remains unverified.'}]
};
