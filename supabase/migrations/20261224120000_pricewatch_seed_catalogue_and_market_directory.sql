-- PRICEWATCH AFRICA initial Benue catalogue and market directory.
-- Product and market reference data only: deliberately no sample prices or fake verification records.

with product_seed(category_slug,name,slug,description) as (
 values
 ('food-staples','Yam','yam','Fresh yam tubers sold individually or in measured lots'),
 ('food-staples','Cassava tuber','cassava-tuber','Fresh cassava tubers'),
 ('food-staples','Garri (white)','garri-white','White cassava granules'),
 ('food-staples','Garri (yellow)','garri-yellow','Yellow cassava granules'),
 ('food-staples','Beans (brown)','beans-brown','Brown beans, dry'),
 ('food-staples','Beans (white)','beans-white','White beans, dry'),
 ('grains-cereals','Rice (local)','rice-local','Locally milled rice'),
 ('grains-cereals','Rice (imported)','rice-imported','Imported rice'),
 ('grains-cereals','Maize grain','maize-grain','Dry maize grain'),
 ('grains-cereals','Millet','millet','Millet grain'),
 ('grains-cereals','Sorghum (guinea corn)','sorghum','Sorghum grain'),
 ('cooking-oils-fats','Palm oil','palm-oil','Edible red palm oil'),
 ('cooking-oils-fats','Groundnut oil','groundnut-oil','Edible groundnut oil'),
 ('cooking-oils-fats','Vegetable oil','vegetable-oil','Refined vegetable cooking oil'),
 ('protein-animal-products','Eggs','eggs','Chicken eggs'),
 ('protein-animal-products','Broiler chicken','broiler-chicken','Whole dressed broiler chicken'),
 ('protein-animal-products','Beef','beef','Fresh beef'),
 ('protein-animal-products','Smoked fish','smoked-fish','Smoked fish'),
 ('protein-animal-products','Fresh catfish','fresh-catfish','Fresh catfish'),
 ('fruits-vegetables','Tomatoes','tomatoes','Fresh tomatoes'),
 ('fruits-vegetables','Fresh pepper','fresh-pepper','Fresh chilli and bell pepper, specify type when reporting'),
 ('fruits-vegetables','Onions','onions','Fresh onions'),
 ('fruits-vegetables','Okra','okra','Fresh okra'),
 ('fruits-vegetables','Egusi (melon seed)','egusi','Shelled melon seeds'),
 ('fruits-vegetables','Pumpkin leaves (Ugu)','ugu-leaves','Fresh pumpkin leaves'),
 ('household-essentials','Laundry detergent','laundry-detergent','Laundry detergent powder'),
 ('household-essentials','Bathing soap','bathing-soap','Toilet and bathing soap'),
 ('household-essentials','Toilet tissue','toilet-tissue','Toilet tissue rolls'),
 ('fuel-energy','Cooking gas (LPG)','cooking-gas-lpg','Liquefied petroleum gas, priced by kilogram'),
 ('fuel-energy','Kerosene','kerosene','Household kerosene'),
 ('personal-care','Toothpaste','toothpaste','Toothpaste, specify pack size and brand'),
 ('personal-care','Sanitary pads','sanitary-pads','Sanitary pads, specify brand and pack count'),
 ('building-materials','Cement','cement','Bagged cement'),
 ('building-materials','Iron rod (12 mm)','iron-rod-12mm','12 mm reinforcement bar')
)
insert into public.products(category_id,name,slug,description)
select c.id,p.name,p.slug,p.description
from product_seed p
join public.product_categories c on c.slug=p.category_slug
where not exists (select 1 from public.products x where x.slug=p.slug);

with variant_seed(slug,variant_name,pack_quantity,pack_unit,comparison_quantity,comparison_unit) as (
 values
 ('yam','Per tuber',1,'tuber',1,'tuber'),('cassava-tuber','Per kilogram',1,'kg',1,'kg'),
 ('garri-white','1 kg measure',1,'kg',1,'kg'),('garri-yellow','1 kg measure',1,'kg',1,'kg'),
 ('beans-brown','50 kg bag',50,'kg',1,'kg'),('beans-white','50 kg bag',50,'kg',1,'kg'),
 ('rice-local','50 kg bag',50,'kg',1,'kg'),('rice-imported','50 kg bag',50,'kg',1,'kg'),
 ('maize-grain','50 kg bag',50,'kg',1,'kg'),('millet','50 kg bag',50,'kg',1,'kg'),
 ('sorghum','50 kg bag',50,'kg',1,'kg'),('palm-oil','1 litre bottle',1,'litre',1,'litre'),
 ('groundnut-oil','1 litre bottle',1,'litre',1,'litre'),('vegetable-oil','1 litre bottle',1,'litre',1,'litre'),
 ('eggs','Crate of 30',30,'egg',1,'egg'),('broiler-chicken','Per bird',1,'bird',1,'bird'),
 ('beef','Per kilogram',1,'kg',1,'kg'),('smoked-fish','Per kilogram',1,'kg',1,'kg'),
 ('fresh-catfish','Per kilogram',1,'kg',1,'kg'),('tomatoes','Per kilogram',1,'kg',1,'kg'),
 ('fresh-pepper','Per kilogram',1,'kg',1,'kg'),('onions','Per kilogram',1,'kg',1,'kg'),
 ('okra','Per kilogram',1,'kg',1,'kg'),('egusi','Per kilogram',1,'kg',1,'kg'),
 ('ugu-leaves','Per bundle',1,'bundle',1,'bundle'),('laundry-detergent','1 kg pack',1,'kg',1,'kg'),
 ('bathing-soap','Per bar',1,'bar',1,'bar'),('toilet-tissue','Pack of 4 rolls',4,'roll',1,'roll'),
 ('cooking-gas-lpg','Per kilogram',1,'kg',1,'kg'),('kerosene','1 litre',1,'litre',1,'litre'),
 ('toothpaste','100 g tube',100,'g',1,'g'),('sanitary-pads','Pack of 8',8,'piece',1,'piece'),
 ('cement','50 kg bag',50,'kg',1,'kg'),('iron-rod-12mm','12 mm bar (12 m)',12,'metre',1,'metre')
)
insert into public.product_variants(product_id,variant_name,pack_quantity,pack_unit,comparison_quantity,comparison_unit)
select p.id,v.variant_name,v.pack_quantity,v.pack_unit,v.comparison_quantity,v.comparison_unit
from variant_seed v
join public.products p on p.slug=v.slug
where not exists (
 select 1 from public.product_variants x
 where x.product_id=p.id and x.variant_name=v.variant_name
   and x.pack_quantity=v.pack_quantity and x.pack_unit=v.pack_unit
);

with settlement_seed(lga_slug,name) as (
 values ('makurdi','Makurdi'),('gboko','Gboko'),('otukpo','Otukpo'),
 ('katsina-ala','Katsina-Ala'),('ukum','Zaki Biam')
)
insert into public.settlements(local_government_id,name,settlement_type)
select l.id,s.name,'town'
from settlement_seed s
join public.local_governments l on l.slug=s.lga_slug
where not exists (
 select 1 from public.settlements x
 where x.local_government_id=l.id and lower(x.name)=lower(s.name)
);

with market_seed(lga_slug,settlement_name,name,address,source_label,source_url) as (
 values
 ('makurdi','Makurdi','Wurukum Market','Wurukum, Makurdi, Benue State','NAERLS Agricultural Performance Survey 2024','https://naerls.gov.ng/wp-content/uploads/2025/04/Agricultural-Performance-Survey-of-2024-Wet-Season-in-Nigeria.pdf'),
 ('makurdi','Makurdi','Wadata Market','Wadata, Makurdi, Benue State','YNaija – Popular markets to visit in Benue','https://ynaija.com/popular-markets-to-visit-in-benue/'),
 ('makurdi','Makurdi','Makurdi Modern Market','Township, Makurdi, Benue State','YNaija – Popular markets to visit in Benue','https://ynaija.com/popular-markets-to-visit-in-benue/'),
 ('makurdi','Makurdi','North Bank Market','North Bank, Makurdi, Benue State','YNaija – Popular markets to visit in Benue','https://ynaija.com/popular-markets-to-visit-in-benue/'),
 ('gboko','Gboko','Gboko Main Market','Gboko, Benue State','NAERLS Agricultural Performance Survey 2024','https://naerls.gov.ng/wp-content/uploads/2025/04/Agricultural-Performance-Survey-of-2024-Wet-Season-in-Nigeria.pdf'),
 ('otukpo','Otukpo','Otukpo Main Market','Otukpo, Benue State','NAERLS Agricultural Performance Survey 2024','https://naerls.gov.ng/wp-content/uploads/2025/04/Agricultural-Performance-Survey-of-2024-Wet-Season-in-Nigeria.pdf'),
 ('otukpo','Otukpo','New Garage Market','Otukpo, Benue State','NAERLS Agricultural Performance Survey 2024','https://naerls.gov.ng/wp-content/uploads/2025/04/Agricultural-Performance-Survey-of-2024-Wet-Season-in-Nigeria.pdf'),
 ('katsina-ala','Katsina-Ala','Katsina-Ala Cattle Market','Katsina-Ala, Benue State','NAERLS Agricultural Performance Survey 2022','https://naerls.gov.ng/wp-content/uploads/2025/04/Agricultural-Performance-Survey-of-2022-Wet-Season-in-Nigeria.pdf'),
 ('ukum','Zaki Biam','Zaki Biam Yam Market','Zaki Biam, Ukum LGA, Benue State','YNaija – Popular markets to visit in Benue','https://ynaija.com/popular-markets-to-visit-in-benue/')
)
insert into public.markets(settlement_id,name,address,directory_source,directory_source_url,directory_reviewed_at)
select s.id,m.name,m.address,m.source_label,m.source_url,now()
from market_seed m
join public.local_governments l on l.slug=m.lga_slug
join public.settlements s on s.local_government_id=l.id and lower(s.name)=lower(m.settlement_name)
where not exists (
 select 1 from public.markets x where x.settlement_id=s.id and lower(x.name)=lower(m.name)
);
