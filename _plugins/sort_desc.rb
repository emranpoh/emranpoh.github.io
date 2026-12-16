# sort_desc: newest first by a property, keeping the data file's order for ties.
#
# Jekyll's own `sort` is not stable, so items with the same date (or year, or sort_key) came out
# in a different order on a Mac than on GitHub's Linux build. This filter sorts on
# [value, position in the data file], so the order is the same everywhere.
#   {% assign items = site.data.events | sort_desc: "date" %}
module SortDesc
  def sort_desc(input, property)
    return input unless input.respond_to?(:each_with_index)
    input.each_with_index
         .sort_by { |item, i| [key_for(item, property), -i] }
         .reverse
         .map(&:first)
  end

  private

  def key_for(item, property)
    v = item.respond_to?(:[]) ? item[property] : nil
    v.nil? ? "" : v.to_s
  end
end

Liquid::Template.register_filter(SortDesc)
