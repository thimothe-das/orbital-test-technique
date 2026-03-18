import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { TableData } from "@/types";

interface DataTableProps {
  data: TableData;
}

export function DataTable({ data }: DataTableProps) {
  return (
    <Card>
      <CardHeader className="pb-2 flex-row items-center gap-2">
        <CardTitle className="text-sm">{data.title}</CardTitle>
        <Badge variant="secondary" className="text-xs">
          {data.data.length} rows
        </Badge>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto rounded-md border">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b bg-muted/50">
                {data.columns.map((col) => (
                  <th
                    key={col}
                    className="px-3 py-2 text-left font-semibold text-muted-foreground whitespace-nowrap"
                  >
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.data.map((row, i) => (
                <tr key={i} className="border-b last:border-0 even:bg-muted/30">
                  {data.columns.map((col) => (
                    <td key={col} className="px-3 py-1.5 whitespace-nowrap">
                      {String(row[col] ?? "")}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
