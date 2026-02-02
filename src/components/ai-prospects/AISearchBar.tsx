import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Search, 
  Sparkles, 
  Loader2, 
  Lightbulb,
  Filter,
  X,
} from 'lucide-react';
import { useAISearch } from '@/hooks/useAISearch';
import { cn } from '@/lib/utils';

interface AISearchBarProps {
  onResultSelect?: (prospectId: string) => void;
  className?: string;
}

const AISearchBar: React.FC<AISearchBarProps> = ({ onResultSelect, className }) => {
  const [query, setQuery] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  
  const { 
    searchResults, 
    parsedFilters, 
    aiExplanation,
    search, 
    isSearching, 
    getSuggestions,
    clearResults,
  } = useAISearch();

  const suggestions = getSuggestions();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      search(query.trim());
      setShowSuggestions(false);
    }
  };

  const handleSuggestionClick = (suggestion: string) => {
    setQuery(suggestion);
    search(suggestion);
    setShowSuggestions(false);
  };

  return (
    <div className={cn('space-y-4', className)}>
      {/* Search Input */}
      <form onSubmit={handleSearch} className="relative">
        <div className="relative">
          <Sparkles className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-primary" />
          <Input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setShowSuggestions(e.target.value.length === 0);
            }}
            onFocus={() => setShowSuggestions(query.length === 0)}
            placeholder="Search with AI: 'Companies hiring DevOps in Bangalore' or 'Funded startups needing cloud...'"
            className="pl-10 pr-24 h-12 text-base"
          />
          <div className="absolute right-2 top-1/2 -translate-y-1/2 flex gap-2">
            {query && (
              <Button 
                type="button" 
                variant="ghost" 
                size="sm"
                onClick={() => {
                  setQuery('');
                  clearResults();
                }}
              >
                <X className="w-4 h-4" />
              </Button>
            )}
            <Button type="submit" size="sm" disabled={isSearching || !query.trim()}>
              {isSearching ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Search className="w-4 h-4" />
              )}
            </Button>
          </div>
        </div>

        {/* Suggestions Dropdown */}
        {showSuggestions && (
          <Card className="absolute z-50 w-full mt-1 shadow-lg">
            <CardContent className="p-3">
              <p className="text-xs text-muted-foreground mb-2 flex items-center gap-1">
                <Lightbulb className="w-3 h-3" /> Try these natural language queries:
              </p>
              <div className="space-y-1">
                {suggestions.map((suggestion, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleSuggestionClick(suggestion)}
                    className="w-full text-left px-3 py-2 text-sm rounded-md hover:bg-muted transition-colors"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </form>

      {/* Parsed Filters Display */}
      {Object.keys(parsedFilters).length > 0 && (
        <div className="flex items-center gap-2 flex-wrap">
          <Filter className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">Detected filters:</span>
          {parsedFilters.industry && (
            <Badge variant="secondary">Industry: {parsedFilters.industry}</Badge>
          )}
          {parsedFilters.city && (
            <Badge variant="secondary">Location: {parsedFilters.city}</Badge>
          )}
          {(parsedFilters.employeeSizeMin || parsedFilters.employeeSizeMax) && (
            <Badge variant="secondary">
              Size: {parsedFilters.employeeSizeMin || 0}-{parsedFilters.employeeSizeMax || '∞'}
            </Badge>
          )}
          {parsedFilters.leadClassification && (
            <Badge variant="secondary" className="capitalize">
              {parsedFilters.leadClassification} leads
            </Badge>
          )}
          {parsedFilters.signalCategory && (
            <Badge variant="secondary">
              Signal: {parsedFilters.signalCategory.replace('_', ' ')}
            </Badge>
          )}
          {parsedFilters.companyType && (
            <Badge variant="secondary" className="capitalize">
              {parsedFilters.companyType}
            </Badge>
          )}
          {parsedFilters.hasSecurityConcern && (
            <Badge variant="secondary">Security concerns</Badge>
          )}
        </div>
      )}

      {/* AI Explanation */}
      {aiExplanation && (
        <p className="text-sm text-muted-foreground bg-muted/50 px-3 py-2 rounded-md">
          <Sparkles className="w-4 h-4 inline mr-2 text-primary" />
          {aiExplanation}
        </p>
      )}

      {/* Search Results */}
      {searchResults.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">
              Search Results ({searchResults.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="max-h-96 overflow-y-auto">
            <div className="space-y-2">
              {searchResults.map((result) => (
                <div
                  key={result.id}
                  className="flex items-center justify-between p-3 rounded-lg border hover:bg-muted/50 cursor-pointer transition-colors"
                  onClick={() => onResultSelect?.(result.id)}
                >
                  <div>
                    <p className="font-medium">{result.company_name}</p>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      {result.industry && <span>{result.industry}</span>}
                      {result.city && <span>• {result.city}</span>}
                      {result.employee_size_label && <span>• {result.employee_size_label}</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {result.lead_classification === 'hot' && (
                      <Badge variant="destructive">HOT</Badge>
                    )}
                    {result.lead_classification === 'warm' && (
                      <Badge className="bg-amber-500">WARM</Badge>
                    )}
                    {result.lead_score && (
                      <Badge variant="outline">Score: {result.lead_score}</Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default AISearchBar;
