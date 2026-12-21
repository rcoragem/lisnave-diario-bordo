export const TABLES: Record<string, string> = {
  tasks: "Tarefas",
  types: "Types",
  om_entries: "Oportunidades de Melhoria",
  rs_entries: "Recomendações de Segurança",
  om_updates: "Atualizações OM",
  rs_updates: "Atualizações RS",
  profiles: "Utilizadores",
};

export function tableLabel(table: string): string {
  return TABLES[table] ?? table;
}
